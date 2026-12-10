import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

import {
  NEXUSMIND_MCP_API_URL,
  REVEAL_UNSUPPORTED_UI_WARNING,
  PERSIST_GROUP_SECRETS_PY,
  createNexusMindMcpClient,
  createModelCatalogService,
  syncAccountGroupKeysViaMcp,
  createAndPersistGroupKey,
  persistLocalGroupSecrets,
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
    dumpAll() {
      return Array.from(map.entries())
        .map(([k, v]) => `${k}=${v}`)
        .join("\n");
    },
  };
}

function createFakeMcpHost(onToolCall, spawnImpl) {
  const calls = [];
  const restCalls = [];
  const ctx = {
    host: {
      request: async (req) => {
        if (req.url === NEXUSMIND_MCP_API_URL && req.method === "POST") {
          const parsed = JSON.parse(String(req.body || "{}"));
          const toolName = parsed?.params?.name;
          const args = parsed?.params?.arguments || {};
          calls.push({ toolName, args });
          return await onToolCall({ id: parsed.id, toolName, args, req });
        }
        restCalls.push({ url: req.url, method: req.method });
        return { status: 404, body: "{}" };
      },
      writeFile: async () => {},
      spawn: spawnImpl,
    },
  };
  return { ctx, calls, restCalls };
}

function rpcOk(id, structuredContent) {
  return {
    status: 200,
    body: JSON.stringify({
      jsonrpc: "2.0",
      id,
      result: { structuredContent },
    }),
  };
}

function rpcError(id, code, message, httpStatus = 200) {
  return {
    status: httpStatus,
    body: JSON.stringify({
      jsonrpc: "2.0",
      id,
      error: { code, message },
    }),
  };
}

test("T216b (1): revela chaves ativas via MCP (user_list_api_keys -> user_reveal_api_key) e grava em AMBOS os auth.json com 0600 sem vazar nada", async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "t216b-dual-auth-"));
  const fakeHome = path.join(tmpRoot, "home");
  const fakePiDir = path.join(tmpRoot, "pi-agent");
  fs.mkdirSync(fakeHome, { recursive: true });
  fs.mkdirSync(fakePiDir, { recursive: true });

  const storage = createMemoryStorage();
  const SECRET_OPENAI = "sk-t216b-openai-secret-111";
  const SECRET_CLAUDE = "sk-t216b-claude-secret-222";
  const stdoutChunks = [];

  try {
    const { ctx, calls, restCalls } = createFakeMcpHost(
      async ({ id, toolName, args }) => {
        if (toolName === "user_list_api_keys") {
          return rpcOk(id, {
            items: [
              { id: 101, name: "Buzz Saldo OpenAI", status: "active", group_id: 17, key_hint: "sk-t216…111" },
              { id: 102, name: "Chave Claude", status: "active", group_id: 16, key_hint: "sk-t216…222" },
            ],
            total: 2,
            page: 1,
            page_size: 100,
          });
        }
        if (toolName === "user_reveal_api_key") {
          if (args.id === 101) {
            return rpcOk(id, { id: 101, name: "Buzz Saldo OpenAI", status: "active", group_id: 17, key: SECRET_OPENAI });
          }
          if (args.id === 102) {
            return rpcOk(id, { id: 102, name: "Chave Claude", status: "active", group_id: 16, key: SECRET_CLAUDE });
          }
        }
        return rpcError(id, -32601, `Unknown tool: ${toolName}`);
      },
      async (_bin, { args }) => {
        const out = execFileSync("python3", ["-c", args[0], args[1]], {
          encoding: "utf8",
          env: {
            ...process.env,
            HOME: fakeHome,
            PI_CODING_AGENT_DIR: fakePiDir,
            NEXUSMIND_AUTH_JSON_PATH: "",
          },
        });
        stdoutChunks.push(out);
        return { exited: Promise.resolve(0) };
      }
    );

    const mcpClient = createNexusMindMcpClient(ctx, {
      getToken: () => "mcp_at_t216b_session",
      storage,
    });

    const res = await syncAccountGroupKeysViaMcp({
      mcpClient,
      groups: [
        { id: 17, provider_id: "nexusmind_openai", name: "Saldo OpenAI" },
        { id: 16, provider_id: "nexusmind_anthropic", name: "Saldo Claude" },
      ],
      existingLocalKeys: {},
      ctx,
    });

    assert.equal(restCalls.length, 0, "Nenhuma chamada REST deve ocorrer");
    assert.deepEqual(res.revealedProviders.sort(), ["nexusmind_anthropic", "nexusmind_openai"]);
    assert.deepEqual(res.createdProviders, []);
    assert.equal(res.revealUnsupported, false);
    assert.equal(res.warning, null);
    assert.equal(calls.filter((c) => c.toolName === "user_list_api_keys").length, 1);
    assert.equal(calls.filter((c) => c.toolName === "user_reveal_api_key").length, 2);

    // Verifica ambos os auth.json gravados atomicamente com permissão 0600
    const buzzAuthPath = path.join(fakeHome, ".buzz", ".pi", "auth.json");
    const piAuthPath = path.join(fakePiDir, "auth.json");

    for (const authPath of [buzzAuthPath, piAuthPath]) {
      assert.ok(fs.existsSync(authPath), `auth.json deve existir em ${authPath}`);
      const mode = fs.statSync(authPath).mode & 0o777;
      assert.equal(mode, 0o600, `permissão de ${authPath} deve ser 0600`);
      const parsed = JSON.parse(fs.readFileSync(authPath, "utf8"));
      assert.equal(parsed.nexusmind_openai.type, "api_key");
      assert.equal(parsed.nexusmind_openai.key, SECRET_OPENAI);
      assert.equal(parsed.nexusmind_anthropic.type, "api_key");
      assert.equal(parsed.nexusmind_anthropic.key, SECRET_CLAUDE);
    }

    // Zero segredos em localStorage e zero segredos em stdout
    const dumpedStorage = storage.dumpAll();
    assert.ok(!dumpedStorage.includes(SECRET_OPENAI), "segredo OpenAI não pode ir para localStorage");
    assert.ok(!dumpedStorage.includes(SECRET_CLAUDE), "segredo Claude não pode ir para localStorage");
    assert.equal(stdoutChunks.join("").trim(), "", "escritor 0600 não pode imprimir nada em stdout");
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("T216b (2): grupo sem chave cria via user_create_api_key { name: 'Buzz <grupo>', group_id } e persiste", async () => {
  const storage = createMemoryStorage();
  const savedBatches = [];
  const CREATED_GEMINI_SECRET = "sk-t216b-created-gemini-333";

  const { ctx, calls } = createFakeMcpHost(async ({ id, toolName, args }) => {
    if (toolName === "user_list_api_keys") {
      return rpcOk(id, {
        items: [{ id: 101, name: "Chave OpenAI", status: "active", group_id: 17 }],
        total: 1,
      });
    }
    if (toolName === "user_reveal_api_key" && args.id === 101) {
      return rpcOk(id, { id: 101, name: "Chave OpenAI", status: "active", group_id: 17, key: "sk-t216b-openai-existing" });
    }
    if (toolName === "user_create_api_key") {
      assert.ok(typeof args.idempotency_key === "string" && args.idempotency_key.length > 0);
      assert.equal(args.body?.name, "Buzz Gemini-Saldo");
      assert.equal(args.body?.group_id, 30);
      return rpcOk(id, {
        id: 205,
        name: args.body.name,
        status: "active",
        group_id: args.body.group_id,
        key: CREATED_GEMINI_SECRET,
      });
    }
    return rpcError(id, -32601, `Unknown tool: ${toolName}`);
  });

  const mcpClient = createNexusMindMcpClient(ctx, {
    getToken: () => "mcp_at_t216b_session",
    storage,
  });

  const res = await syncAccountGroupKeysViaMcp({
    mcpClient,
    groups: [
      { id: 17, provider_id: "nexusmind_openai", name: "Saldo OpenAI" },
      { id: 30, provider_id: "nexusmind_gemini", name: "Gemini-Saldo" },
    ],
    activeGroups: {
      nexusmind_openai: { id: "nexusmind_openai", groupId: 17, enabled: true },
      nexusmind_gemini: { id: "nexusmind_gemini", groupId: 30, enabled: true },
    },
    existingLocalKeys: {},
    saveLocalKeys: async (map) => {
      savedBatches.push(map);
    },
  });

  assert.deepEqual(res.revealedProviders, ["nexusmind_openai"]);
  assert.deepEqual(res.createdProviders, ["nexusmind_gemini"]);
  assert.equal(savedBatches.length, 1);
  assert.equal(savedBatches[0].nexusmind_openai, "sk-t216b-openai-existing");
  assert.equal(savedBatches[0].nexusmind_gemini, CREATED_GEMINI_SECRET);
  assert.equal(calls.filter((c) => c.toolName === "user_create_api_key").length, 1);
  assert.ok(!storage.dumpAll().includes(CREATED_GEMINI_SECRET));
});

test("T216b (3): servidor antigo sem user_reveal_api_key cria APENAS para grupos sem chave local e exibe aviso na UI", async () => {
  const storage = createMemoryStorage();
  const saved = {};
  const CREATED_GROK_SECRET = "sk-t216b-fallback-grok-444";

  const { ctx, calls } = createFakeMcpHost(async ({ id, toolName, args }) => {
    if (toolName === "user_get_model_catalog") {
      return rpcOk(id, {
        generated_at: "2026-12-09T20:00:00Z",
        hash: "hash_t216b_old_server",
        keys: [
          { id: 101, name: "Chave OpenAI", status: "active", group_id: 17, key_hint: "sk-old…111" },
          { id: 103, name: "Chave Grok", status: "active", group_id: 25, key_hint: "sk-old…222" },
        ],
        groups: [
          {
            id: 17,
            provider_id: "nexusmind_openai",
            name: "Saldo OpenAI",
            platform: "openai",
            rate_multiplier: 1.0,
            has_key: true,
            models: [{ id: "gpt-5", price: { source: "none", input_per_mtok: null, output_per_mtok: null, cache_read_per_mtok: null, cache_write_per_mtok: null, effective_multiplier: 1 }, available: true }],
          },
          {
            id: 25,
            provider_id: "nexusmind_grok",
            name: "Grok",
            platform: "openai",
            rate_multiplier: 1.0,
            has_key: true,
            models: [{ id: "grok-4", price: { source: "none", input_per_mtok: null, output_per_mtok: null, cache_read_per_mtok: null, cache_write_per_mtok: null, effective_multiplier: 1 }, available: true }],
          },
        ],
      });
    }
    if (toolName === "user_list_api_keys") {
      return rpcOk(id, {
        items: [
          { id: 101, name: "Chave OpenAI", status: "active", group_id: 17 },
          { id: 103, name: "Chave Grok", status: "active", group_id: 25 },
        ],
      });
    }
    if (toolName === "user_reveal_api_key") {
      return rpcError(id, -32601, "Unknown tool: user_reveal_api_key");
    }
    if (toolName === "user_create_api_key") {
      // Só pode criar para Grok (group_id 25), pois OpenAI (17) já tem chave local!
      assert.equal(args.body?.group_id, 25);
      assert.equal(args.body?.name, "Buzz Grok");
      return rpcOk(id, {
        id: 299,
        name: args.body.name,
        status: "active",
        group_id: 25,
        key: CREATED_GROK_SECRET,
      });
    }
    return rpcError(id, -32601, `Unknown tool: ${toolName}`);
  });

  const service = createModelCatalogService(ctx, {
    getToken: () => "mcp_at_t216b_old_server",
    getLocalKeys: () => ({ nexusmind_openai: "sk-local-existing-openai-999" }),
    syncGroupKeysViaMcp: true,
    getActiveGroups: () => ({
      nexusmind_openai: { id: "nexusmind_openai", groupId: 17, enabled: true },
      nexusmind_grok: { id: "nexusmind_grok", groupId: 25, enabled: true },
    }),
    saveLocalKeys: async (map) => {
      Object.assign(saved, map);
    },
    storage,
    targetWriter: async () => ({ piWritten: true, gooseWritten: true }),
  });

  const syncRes = await service.sync({ force: true, reason: "manual" });

  assert.equal(syncRes.status, "updated");
  assert.equal(syncRes.keySyncWarning, REVEAL_UNSUPPORTED_UI_WARNING);
  assert.equal(calls.filter((c) => c.toolName === "user_create_api_key").length, 1);
  assert.equal(saved.nexusmind_grok, CREATED_GROK_SECRET);
  assert.equal(saved.nexusmind_openai, undefined, "não deve sobrescrever nem recriar chave para grupo com segredo local");

  const grokGroup = syncRes.snapshot.groups.find((g) => g.provider_id === "nexusmind_grok");
  assert.equal(grokGroup.has_local_secret, true);
  assert.equal(grokGroup.needs_key_paste, false);

  // Nenhum segredo no snapshot salvo em localStorage ou no aviso de UI
  assert.ok(!storage.dumpAll().includes(CREATED_GROK_SECRET));
  assert.ok(!String(syncRes.keySyncWarning).includes(CREATED_GROK_SECRET));
});

test("T216b (4): ignora chaves revogadas/inativas (na lista ou HTTP 410 no reveal) e cria nova chave ativa", async () => {
  const storage = createMemoryStorage();
  const saved = {};
  const FRESH_CLAUDE_SECRET = "sk-t216b-fresh-claude-555";
  const SECOND_OPENAI_SECRET = "sk-t216b-second-openai-666";

  const { ctx, calls } = createFakeMcpHost(async ({ id, toolName, args }) => {
    if (toolName === "user_list_api_keys") {
      return rpcOk(id, {
        items: [
          // Grupo 16 (Claude): 1 revogada na lista + 1 que aparece active mas retorna 410 no reveal
          { id: 301, name: "Buzz Saldo Claude", status: "revoked", group_id: 16 },
          { id: 302, name: "Chave Claude Expirada", status: "active", group_id: 16 },
          // Grupo 17 (OpenAI): 1 active que retorna 410 no reveal + 1 segunda active válida
          { id: 401, name: "Buzz Saldo OpenAI", status: "active", group_id: 17 },
          { id: 402, name: "OpenAI Backup", status: "active", group_id: 17 },
        ],
      });
    }
    if (toolName === "user_reveal_api_key") {
      if (args.id === 302) {
        return {
          status: 410,
          body: JSON.stringify({ error: { message: "API key is not active" } }),
        };
      }
      if (args.id === 401) {
        return {
          status: 410,
          body: JSON.stringify({ error: { message: "API key is not active" } }),
        };
      }
      if (args.id === 402) {
        return rpcOk(id, { id: 402, name: "OpenAI Backup", status: "active", group_id: 17, key: SECOND_OPENAI_SECRET });
      }
    }
    if (toolName === "user_create_api_key") {
      assert.equal(args.body?.group_id, 16);
      assert.equal(args.body?.name, "Buzz Saldo Claude");
      return rpcOk(id, {
        id: 399,
        name: args.body.name,
        status: "active",
        group_id: 16,
        key: FRESH_CLAUDE_SECRET,
      });
    }
    return rpcError(id, -32601, `Unknown tool: ${toolName}`);
  });

  const mcpClient = createNexusMindMcpClient(ctx, {
    getToken: () => "mcp_at_t216b_revoked",
    storage,
  });

  const res = await syncAccountGroupKeysViaMcp({
    mcpClient,
    groups: [
      { id: 16, provider_id: "nexusmind_anthropic", name: "Saldo Claude" },
      { id: 17, provider_id: "nexusmind_openai", name: "Saldo OpenAI" },
    ],
    activeGroups: {
      nexusmind_anthropic: { id: "nexusmind_anthropic", groupId: 16, enabled: true },
      nexusmind_openai: { id: "nexusmind_openai", groupId: 17, enabled: true },
    },
    existingLocalKeys: {},
    saveLocalKeys: async (map) => {
      Object.assign(saved, map);
    },
  });

  // Nunca tentou revelar a chave 301 (já status=revoked na lista)
  assert.ok(!calls.some((c) => c.toolName === "user_reveal_api_key" && c.args.id === 301));
  assert.deepEqual(res.revealedProviders, ["nexusmind_openai"]);
  assert.deepEqual(res.createdProviders, ["nexusmind_anthropic"]);
  assert.equal(saved.nexusmind_openai, SECOND_OPENAI_SECRET);
  assert.equal(saved.nexusmind_anthropic, FRESH_CLAUDE_SECRET);
});

test("T216b (5): 6º grupo dinâmico novo na conta é sincronizado automaticamente sem lista fixa", async () => {
  const storage = createMemoryStorage();
  const saved = {};
  const SECRET_DEEPSEEK = "sk-t216b-deepseek-6th-group-777";

  const { ctx } = createFakeMcpHost(async ({ id, toolName, args }) => {
    if (toolName === "user_get_model_catalog") {
      return rpcOk(id, {
        generated_at: "2026-12-09T21:00:00Z",
        hash: "hash_t216b_6_groups",
        keys: [
          { id: 11, name: "OpenAI", status: "active", group_id: 17 },
          { id: 12, name: "Claude", status: "active", group_id: 16 },
          { id: 13, name: "Antigravity", status: "active", group_id: 24 },
          { id: 14, name: "Grok", status: "active", group_id: 25 },
          { id: 15, name: "Gemini", status: "active", group_id: 30 },
        ],
        groups: [
          { id: 17, provider_id: "nexusmind_openai", name: "Saldo OpenAI", platform: "openai", rate_multiplier: 1, has_key: true, models: [{ id: "gpt-5", price: { source: "none", input_per_mtok: null, output_per_mtok: null, cache_read_per_mtok: null, cache_write_per_mtok: null, effective_multiplier: 1 }, available: true }] },
          { id: 16, provider_id: "nexusmind_anthropic", name: "Saldo Claude", platform: "anthropic", rate_multiplier: 1, has_key: true, models: [{ id: "claude-sonnet-4-6", price: { source: "none", input_per_mtok: null, output_per_mtok: null, cache_read_per_mtok: null, cache_write_per_mtok: null, effective_multiplier: 1 }, available: true }] },
          { id: 24, provider_id: "nexusmind_antigravity", name: "Antigravity-Saldo", platform: "antigravity", rate_multiplier: 1, has_key: true, models: [{ id: "gemini-2.5-flash", price: { source: "none", input_per_mtok: null, output_per_mtok: null, cache_read_per_mtok: null, cache_write_per_mtok: null, effective_multiplier: 1 }, available: true }] },
          { id: 25, provider_id: "nexusmind_grok", name: "Grok", platform: "openai", rate_multiplier: 1, has_key: true, models: [{ id: "grok-4", price: { source: "none", input_per_mtok: null, output_per_mtok: null, cache_read_per_mtok: null, cache_write_per_mtok: null, effective_multiplier: 1 }, available: true }] },
          { id: 30, provider_id: "nexusmind_gemini", name: "Gemini-Saldo", platform: "gemini", rate_multiplier: 1, has_key: true, models: [{ id: "gemini-2.5-pro", price: { source: "none", input_per_mtok: null, output_per_mtok: null, cache_read_per_mtok: null, cache_write_per_mtok: null, effective_multiplier: 1 }, available: true }] },
          // 6º grupo novo na conta, sem chave ainda!
          { id: 99, name: "DeepSeek", platform: "openai", rate_multiplier: 0.5, has_key: false, models: [{ id: "deepseek-r1", price: { source: "none", input_per_mtok: null, output_per_mtok: null, cache_read_per_mtok: null, cache_write_per_mtok: null, effective_multiplier: 0.5 }, available: true }] },
        ],
      });
    }
    if (toolName === "user_list_api_keys") {
      return rpcOk(id, {
        items: [
          { id: 11, name: "OpenAI", status: "active", group_id: 17 },
          { id: 12, name: "Claude", status: "active", group_id: 16 },
          { id: 13, name: "Antigravity", status: "active", group_id: 24 },
          { id: 14, name: "Grok", status: "active", group_id: 25 },
          { id: 15, name: "Gemini", status: "active", group_id: 30 },
        ],
      });
    }
    if (toolName === "user_reveal_api_key") {
      return rpcOk(id, { id: args.id, status: "active", key: `sk-t216b-group-key-${args.id}` });
    }
    if (toolName === "user_create_api_key") {
      assert.equal(args.body?.group_id, 99);
      assert.equal(args.body?.name, "Buzz DeepSeek");
      return rpcOk(id, {
        id: 990,
        name: "Buzz DeepSeek",
        status: "active",
        group_id: 99,
        key: SECRET_DEEPSEEK,
      });
    }
    return rpcError(id, -32601, `Unknown tool: ${toolName}`);
  });

  const service = createModelCatalogService(ctx, {
    getToken: () => "mcp_at_t216b_6th",
    getLocalKeys: () => ({}),
    syncGroupKeysViaMcp: true,
    getActiveGroups: () => ({
      nexusmind_openai: { id: "nexusmind_openai", groupId: 17, enabled: true },
      nexusmind_anthropic: { id: "nexusmind_anthropic", groupId: 16, enabled: true },
      nexusmind_antigravity: { id: "nexusmind_antigravity", groupId: 24, enabled: true },
      nexusmind_grok: { id: "nexusmind_grok", groupId: 25, enabled: true },
      nexusmind_gemini: { id: "nexusmind_gemini", groupId: 30, enabled: true },
      nexusmind_deepseek: { id: "nexusmind_deepseek", groupId: 99, enabled: true },
    }),
    saveLocalKeys: async (map) => {
      Object.assign(saved, map);
    },
    storage,
    targetWriter: async () => ({ piWritten: true, gooseWritten: true }),
  });

  const syncRes = await service.sync({ force: true, reason: "manual" });
  assert.equal(syncRes.status, "updated");
  assert.equal(syncRes.snapshot.groups.length, 6);

  const deepseek = syncRes.snapshot.groups.find((g) => g.id === 99);
  assert.ok(deepseek, "6º grupo DeepSeek deve estar no snapshot");
  assert.equal(deepseek.has_key, true);
  assert.equal(deepseek.has_local_secret, true);
  assert.equal(deepseek.needs_key_paste, false);
  assert.equal(saved[deepseek.provider_id], SECRET_DEEPSEEK);
  assert.equal(Object.keys(saved).length, 6, "todos os 6 grupos devem ter sido persistidos");
  assert.ok(!storage.dumpAll().includes(SECRET_DEEPSEEK));
});

test("T216b (6): createAndPersistGroupKey via mcpClient usa user_create_api_key e sanitiza cache de user_list_api_keys", async () => {
  const storage = createMemoryStorage();
  const saved = {};
  const SECRET_LEAK_TEST = "sk-t216b-never-in-localstorage-888";
  const SECRET_NEW_MANUAL = "sk-t216b-created-manual-999";

  const { ctx, calls, restCalls } = createFakeMcpHost(async ({ id, toolName, args }) => {
    if (toolName === "user_list_api_keys") {
      // Mesmo se o servidor retornar campo `key` em user_list_api_keys, o cache em localStorage NÃO pode gravá-lo
      return rpcOk(id, {
        items: [{ id: 1, name: "Legada", status: "active", group_id: 17, key: SECRET_LEAK_TEST }],
      });
    }
    if (toolName === "user_create_api_key") {
      return rpcOk(id, {
        id: 505,
        name: args.body.name,
        status: "active",
        group_id: args.body.group_id,
        key: SECRET_NEW_MANUAL,
      });
    }
    return rpcError(id, -32601, `Unknown tool: ${toolName}`);
  });

  const mcpClient = createNexusMindMcpClient(ctx, {
    getToken: () => "mcp_at_t216b_sec",
    storage,
  });

  await mcpClient.listApiKeys({ page: 1, page_size: 100 });
  assert.ok(!storage.dumpAll().includes(SECRET_LEAK_TEST), "listApiKeys deve remover `key` antes de gravar no cache");

  const created = await createAndPersistGroupKey({
    mcpClient,
    group: { id: 30, provider_id: "nexusmind_gemini", name: "Gemini-Saldo" },
    saveLocalKeys: async (map) => {
      Object.assign(saved, map);
    },
  });

  assert.equal(created.ok, true);
  assert.equal(created.keyId, 505);
  assert.equal(saved.nexusmind_gemini, SECRET_NEW_MANUAL);
  assert.equal(restCalls.length, 0);
  assert.equal(calls.filter((c) => c.toolName === "user_create_api_key").length, 1);
  assert.ok(!storage.dumpAll().includes(SECRET_NEW_MANUAL));
});

test("T216c (a): grupo inativo sem chave -> 0 criações automáticas (permanece sem chave para botão explícito 'Criar chave')", async () => {
  const storage = createMemoryStorage();
  const saved = {};

  const { ctx, calls } = createFakeMcpHost(async ({ id, toolName }) => {
    if (toolName === "user_get_model_catalog") {
      return rpcOk(id, {
        generated_at: "2026-12-09T22:00:00Z",
        hash: "hash_t216c_inactive_no_key",
        keys: [],
        groups: [
          {
            id: 70,
            provider_id: "nexusmind_gratuito",
            name: "Gratuito",
            platform: "openai",
            rate_multiplier: 1,
            has_key: false,
            models: [{ id: "gpt-free", price: { source: "none", input_per_mtok: null, output_per_mtok: null, cache_read_per_mtok: null, cache_write_per_mtok: null, effective_multiplier: 1 }, available: true }],
          },
        ],
      });
    }
    if (toolName === "user_list_api_keys") {
      return rpcOk(id, { items: [], total: 0 });
    }
    if (toolName === "user_create_api_key") {
      assert.fail("NÃO pode chamar user_create_api_key para grupo inativo sem chave");
    }
    return rpcError(id, -32601, `Unknown tool: ${toolName}`);
  });

  const mcpClient = createNexusMindMcpClient(ctx, {
    getToken: () => "mcp_at_t216c_a",
    storage,
  });

  const directRes = await syncAccountGroupKeysViaMcp({
    mcpClient,
    groups: [{ id: 70, provider_id: "nexusmind_gratuito", name: "Gratuito" }],
    activeGroups: {
      nexusmind_openai: { id: "nexusmind_openai", groupId: 17, enabled: true },
      nexusmind_gratuito: { id: "nexusmind_gratuito", groupId: 70, enabled: false },
    },
    existingLocalKeys: {},
    saveLocalKeys: async (map) => {
      Object.assign(saved, map);
    },
  });

  assert.deepEqual(directRes.createdProviders, []);
  assert.deepEqual(directRes.revealedProviders, []);
  assert.deepEqual(directRes.skippedProviders, ["nexusmind_gratuito"]);
  assert.equal(calls.filter((c) => c.toolName === "user_create_api_key").length, 0);
  assert.equal(Object.keys(saved).length, 0);

  // Também valida via createModelCatalogService: grupo permanece com has_key=false (exibe botão 'Criar chave' na UI)
  const service = createModelCatalogService(ctx, {
    getToken: () => "mcp_at_t216c_a",
    getLocalKeys: () => ({}),
    syncGroupKeysViaMcp: true,
    getActiveGroups: () => ({
      nexusmind_openai: { id: "nexusmind_openai", groupId: 17, enabled: true },
      nexusmind_gratuito: { id: "nexusmind_gratuito", groupId: 70, enabled: false },
    }),
    saveLocalKeys: async (map) => {
      Object.assign(saved, map);
    },
    storage,
    targetWriter: async () => ({ piWritten: true, gooseWritten: true }),
  });

  const syncRes = await service.sync({ force: true, reason: "manual" });
  assert.equal(syncRes.status, "updated");
  const grp = syncRes.snapshot.groups.find((g) => g.id === 70);
  assert.equal(grp.has_key, false);
  assert.equal(calls.filter((c) => c.toolName === "user_create_api_key").length, 0);
});

test("T216c (b): grupo ativo sem chave -> 1 criação automática com nome 'Buzz <grupo>'", async () => {
  const storage = createMemoryStorage();
  const saved = {};
  const SECRET_ACTIVE = "sk-t216c-active-created-101";

  const { ctx, calls } = createFakeMcpHost(async ({ id, toolName, args }) => {
    if (toolName === "user_list_api_keys") {
      return rpcOk(id, { items: [], total: 0 });
    }
    if (toolName === "user_create_api_key") {
      assert.equal(args.body?.group_id, 30);
      assert.equal(args.body?.name, "Buzz Gemini-Saldo");
      return rpcOk(id, {
        id: 801,
        name: args.body.name,
        status: "active",
        group_id: 30,
        key: SECRET_ACTIVE,
      });
    }
    return rpcError(id, -32601, `Unknown tool: ${toolName}`);
  });

  const mcpClient = createNexusMindMcpClient(ctx, {
    getToken: () => "mcp_at_t216c_b",
    storage,
  });

  const res = await syncAccountGroupKeysViaMcp({
    mcpClient,
    groups: [
      { id: 30, provider_id: "nexusmind_gemini", name: "Gemini-Saldo" },
      { id: 70, provider_id: "nexusmind_gratuito", name: "Gratuito" },
    ],
    activeGroups: {
      nexusmind_gemini: { id: "nexusmind_gemini", groupId: 30, enabled: true },
    },
    existingLocalKeys: {},
    saveLocalKeys: async (map) => {
      Object.assign(saved, map);
    },
  });

  assert.deepEqual(res.createdProviders, ["nexusmind_gemini"]);
  assert.deepEqual(res.skippedProviders, ["nexusmind_gratuito"]);
  assert.equal(calls.filter((c) => c.toolName === "user_create_api_key").length, 1);
  assert.equal(saved.nexusmind_gemini, SECRET_ACTIVE);
  assert.equal(saved.nexusmind_gratuito, undefined);
  assert.ok(!storage.dumpAll().includes(SECRET_ACTIVE));
});

test("T216c (c): duas sincronizações seguidas -> continua 1 criação no total (e guarda contra duplicação revela 'Buzz <grupo>' existente)", async () => {
  const storage = createMemoryStorage();
  const saved = {};
  const serverKeys = [];
  const SECRET_ONCE = "sk-t216c-created-once-202";

  const { ctx, calls } = createFakeMcpHost(async ({ id, toolName, args }) => {
    if (toolName === "user_list_api_keys") {
      return rpcOk(id, {
        items: serverKeys.map(({ key: _secret, ...meta }) => meta),
        total: serverKeys.length,
      });
    }
    if (toolName === "user_reveal_api_key") {
      const found = serverKeys.find((k) => k.id === args.id);
      if (!found) return rpcError(id, -32000, "not found", 404);
      return rpcOk(id, found);
    }
    if (toolName === "user_create_api_key") {
      const created = {
        id: 900 + serverKeys.length + 1,
        name: args.body.name,
        status: "active",
        group_id: args.body.group_id,
        key: SECRET_ONCE,
      };
      serverKeys.push(created);
      return rpcOk(id, created);
    }
    return rpcError(id, -32601, `Unknown tool: ${toolName}`);
  });

  const mcpClient = createNexusMindMcpClient(ctx, {
    getToken: () => "mcp_at_t216c_c",
    storage,
  });

  const activeGroups = {
    nexusmind_gemini: { id: "nexusmind_gemini", groupId: 30, enabled: true },
  };
  const groups = [{ id: 30, provider_id: "nexusmind_gemini", name: "Gemini-Saldo" }];

  // Sync 1: cria 1 chave "Buzz Gemini-Saldo"
  const r1 = await syncAccountGroupKeysViaMcp({
    mcpClient,
    groups,
    activeGroups,
    existingLocalKeys: {},
    saveLocalKeys: async (map) => {
      Object.assign(saved, map);
    },
  });
  assert.deepEqual(r1.createdProviders, ["nexusmind_gemini"]);
  assert.equal(calls.filter((c) => c.toolName === "user_create_api_key").length, 1);

  // Sync 2 (mesmo sem segredo local): vê "Buzz Gemini-Saldo" ativa e revela em vez de criar outra
  const r2 = await syncAccountGroupKeysViaMcp({
    mcpClient,
    groups,
    activeGroups,
    existingLocalKeys: {},
    saveLocalKeys: async (map) => {
      Object.assign(saved, map);
    },
  });
  assert.deepEqual(r2.createdProviders, []);
  assert.deepEqual(r2.revealedProviders, ["nexusmind_gemini"]);
  assert.equal(calls.filter((c) => c.toolName === "user_create_api_key").length, 1);
  assert.equal(calls.filter((c) => c.toolName === "user_reveal_api_key").length, 1);

  // Guarda contra duplicação também no botão explícito createAndPersistGroupKey
  const manualRes = await createAndPersistGroupKey({
    mcpClient,
    group: { id: 30, provider_id: "nexusmind_gemini", name: "Gemini-Saldo" },
    saveLocalKeys: async (map) => {
      Object.assign(saved, map);
    },
  });
  assert.equal(manualRes.ok, true);
  assert.equal(manualRes.reusedExisting, true);
  assert.equal(calls.filter((c) => c.toolName === "user_create_api_key").length, 1);
  assert.equal(saved.nexusmind_gemini, SECRET_ONCE);
});

test("T216c (d): grupo inativo com chave ativa -> revela via user_reveal_api_key com 0 criações", async () => {
  const storage = createMemoryStorage();
  const saved = {};
  const SECRET_INACTIVE_EXISTING = "sk-t216c-inactive-existing-303";

  const { ctx, calls } = createFakeMcpHost(async ({ id, toolName, args }) => {
    if (toolName === "user_list_api_keys") {
      return rpcOk(id, {
        items: [
          { id: 777, name: "Chave Legada Inativo", status: "active", group_id: 88, key_hint: "sk-t216…303" },
        ],
        total: 1,
      });
    }
    if (toolName === "user_reveal_api_key" && args.id === 777) {
      return rpcOk(id, {
        id: 777,
        name: "Chave Legada Inativo",
        status: "active",
        group_id: 88,
        key: SECRET_INACTIVE_EXISTING,
      });
    }
    if (toolName === "user_create_api_key") {
      assert.fail("NÃO pode criar chave quando grupo inativo já tem chave ativa");
    }
    return rpcError(id, -32601, `Unknown tool: ${toolName}`);
  });

  const mcpClient = createNexusMindMcpClient(ctx, {
    getToken: () => "mcp_at_t216c_d",
    storage,
  });

  const res = await syncAccountGroupKeysViaMcp({
    mcpClient,
    groups: [{ id: 88, provider_id: "nexusmind_legado", name: "Grupo Legado" }],
    activeGroups: {
      nexusmind_openai: { id: "nexusmind_openai", groupId: 17, enabled: true },
      nexusmind_legado: { id: "nexusmind_legado", groupId: 88, enabled: false },
    },
    existingLocalKeys: {},
    saveLocalKeys: async (map) => {
      Object.assign(saved, map);
    },
  });

  assert.deepEqual(res.revealedProviders, ["nexusmind_legado"]);
  assert.deepEqual(res.createdProviders, []);
  assert.equal(calls.filter((c) => c.toolName === "user_reveal_api_key").length, 1);
  assert.equal(calls.filter((c) => c.toolName === "user_create_api_key").length, 0);
  assert.equal(saved.nexusmind_legado, SECRET_INACTIVE_EXISTING);
  assert.ok(!storage.dumpAll().includes(SECRET_INACTIVE_EXISTING));
});
