import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  NEXUSMIND_API_BASE_URL,
  NEXUSMIND_MCP_ENDPOINT,
  NEXUSMIND_CACHE_PREFIX,
  isMcpToken,
  unwrapApiEnvelope,
  formatDataAge,
  formatResourceStatusLabel,
  createInitialResourceState,
  createNexusMindApiClient,
} from "./plugin.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      map.set(k, String(v));
    },
    removeItem: (k) => {
      map.delete(k);
    },
    _dump: () => Object.fromEntries(map.entries()),
  };
}

function okEnvelope(data) {
  return {
    status: 200,
    body: JSON.stringify({ code: 0, message: "success", data }),
  };
}

function mcpEnvelope(toolPayload) {
  return {
    status: 200,
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      result: {
        content: [
          {
            type: "text",
            text: JSON.stringify({ ok: true, result: { data: toolPayload } }),
          },
        ],
      },
    }),
  };
}

function walkSrcFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkSrcFiles(full));
    } else if (/\.(ts|tsx|js|jsx|mjs)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

test("T145: parsing completo das 15 rotas REST do Sub2API com fixtures JSON (sem rede)", async () => {
  const calls = [];
  const storage = createMemoryStorage();
  const fixedNow = new Date("2026-12-09T03:00:00.000Z");

  const fixtures = {
    "GET /user/profile": {
      id: 7,
      email: "conta@nexusmind.digital",
      username: "conta_real",
      role: "admin",
      balance: 1234.56,
      concurrency: 20,
      status: "active",
      allowed_groups: [1, 5, 8],
      active_api_keys: 3,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-12-09T00:00:00Z",
    },
    "GET /wallet/balance": {
      balance: 1234.56,
      currency: "USD",
    },
    "GET /user/platform-quotas": {
      platform_quotas: [
        { platform: "openai", limit: 100, used: 12.5, remaining: 87.5 },
        { platform: "anthropic", limit: 200, used: 45.0, remaining: 155.0 },
      ],
    },
    "GET /usage/dashboard/snapshot-v2": {
      stats: {
        total_api_keys: 5,
        active_api_keys: 3,
        total_requests: 900,
        total_input_tokens: 100000,
        total_output_tokens: 50000,
        total_cache_creation_tokens: 0,
        total_cache_read_tokens: 10000,
        total_tokens: 160000,
        total_cost: 4.2,
        total_actual_cost: 3.8,
        today_requests: 42,
        today_input_tokens: 12000,
        today_output_tokens: 4000,
        today_cache_creation_tokens: 0,
        today_cache_read_tokens: 1000,
        today_tokens: 17000,
        today_cost: 0.45,
        today_actual_cost: 0.41,
        average_duration_ms: 820,
        rpm: 1.5,
        tpm: 950,
      },
      trend: [
        {
          date: "2026-12-08",
          requests: 42,
          input_tokens: 12000,
          output_tokens: 4000,
          cache_tokens: 1000,
          total_tokens: 17000,
          cost: 0.45,
          actual_cost: 0.41,
        },
      ],
      models: [
        {
          model: "claude-sonnet-4-6",
          requests: 30,
          input_tokens: 9000,
          output_tokens: 3000,
          cache_tokens: 1000,
          total_tokens: 13000,
          cost: 0.35,
          actual_cost: 0.31,
        },
      ],
      groups: [],
      start_date: "2026-12-01",
      end_date: "2026-12-09",
      granularity: "day",
    },
    "GET /usage/dashboard/stats": {
      total_api_keys: 5,
      active_api_keys: 3,
      total_requests: 900,
      total_input_tokens: 100000,
      total_output_tokens: 50000,
      total_cache_creation_tokens: 0,
      total_cache_read_tokens: 10000,
      total_tokens: 160000,
      total_cost: 4.2,
      total_actual_cost: 3.8,
      today_requests: 42,
      today_input_tokens: 12000,
      today_output_tokens: 4000,
      total_cache_tokens: 1000,
      today_cache_creation_tokens: 0,
      today_cache_read_tokens: 1000,
      today_tokens: 17000,
      today_cost: 0.45,
      today_actual_cost: 0.41,
      average_duration_ms: 820,
      rpm: 1.5,
      tpm: 950,
    },
    "GET /usage/dashboard/trend": {
      trend: [
        {
          date: "2026-12-09",
          requests: 10,
          input_tokens: 500,
          output_tokens: 300,
          cache_tokens: 0,
          total_tokens: 800,
          cost: 0.02,
          actual_cost: 0.02,
        },
      ],
      start_date: "2026-12-01",
      end_date: "2026-12-09",
      granularity: "day",
    },
    "GET /usage/dashboard/models": {
      models: [
        {
          model: "gpt-5.4",
          requests: 12,
          input_tokens: 4000,
          output_tokens: 1500,
          cache_tokens: 0,
          total_tokens: 5500,
          cost: 0.12,
          actual_cost: 0.11,
        },
      ],
      start_date: "2026-12-01",
      end_date: "2026-12-09",
    },
    "GET /usage/stats": {
      total_requests: 900,
      total_input_tokens: 100000,
      total_output_tokens: 50000,
      total_cache_tokens: 10000,
      total_tokens: 160000,
      total_cost: 4.2,
      total_actual_cost: 3.8,
      average_duration_ms: 820,
    },
    "GET /usage": {
      items: [
        {
          id: 991,
          user_id: 7,
          api_key_id: 11,
          group_id: 5,
          model: "claude-sonnet-4-6",
          stream: true,
          input_tokens: 1000,
          output_tokens: 400,
          cache_creation_tokens: 0,
          cache_read_tokens: 0,
          total_tokens: 1400,
          total_cost: 0.03,
          actual_cost: 0.03,
          created_at: "2026-12-09T02:50:00Z",
        },
      ],
      total: 1,
      page: 2,
      page_size: 25,
      pages: 1,
    },
    "GET /usage/errors": {
      items: [
        {
          id: 301,
          model: "gpt-5.4",
          status_code: 429,
          error_type: "rate_limit",
          error_message: "Too many requests",
          created_at: "2026-12-09T02:45:00Z",
        },
      ],
      total: 1,
      page: 1,
      page_size: 20,
      pages: 1,
    },
    "GET /keys": {
      items: [
        {
          id: 11,
          user_id: 7,
          name: "chave-producao",
          status: "active",
          group_id: 5,
          created_at: "2026-06-01T00:00:00Z",
          updated_at: "2026-12-01T00:00:00Z",
        },
      ],
      total: 1,
      page: 1,
      page_size: 50,
      pages: 1,
    },
    "POST /usage/dashboard/api-keys-usage": {
      stats: {
        "11": {
          today_actual_cost: 0.41,
          total_actual_cost: 3.8,
        },
      },
    },
    "GET /channels/available": [
      {
        platform: "anthropic",
        name: "Anthropic",
        groups: [],
        models: [],
      },
    ],
    "GET /subscriptions/summary": {
      subscriptions: [
        {
          id: 1,
          group_id: 5,
          group_name: "Saldo Claude",
          status: "active",
          expires_at: "2027-01-01T00:00:00Z",
        },
      ],
    },
    "GET /channel-monitor-v2/snapshot": {
      generated_at: "2026-12-09T02:59:00Z",
      overall_health: { status: "healthy", score: 99.2 },
      metrics: [],
    },
  };

  const ctx = {
    host: {
      request: async (opts) => {
        calls.push(opts);
        assert.equal(opts.headers.Authorization, "Bearer jwt_session_token_abc");
        const parsedUrl = new URL(opts.url);
        const relPath = parsedUrl.pathname.replace(/^\/api\/v1/, "");
        const key = `${opts.method} ${relPath}`;
        assert.ok(key in fixtures, `Fixture não encontrada para ${key}`);
        return okEnvelope(fixtures[key]);
      },
    },
  };

  const client = createNexusMindApiClient(ctx, {
    getToken: () => "jwt_session_token_abc",
    storage,
    now: () => fixedNow,
  });

  const r1 = await client.getUserProfile();
  assert.equal(r1.status, "live");
  assert.equal(r1.source, "rest");
  assert.equal(r1.fetched_at, fixedNow.toISOString());
  assert.equal(r1.data.balance, 1234.56);

  const r2 = await client.getWalletBalance();
  assert.equal(r2.status, "live");
  assert.equal(r2.data.balance, 1234.56);

  const r3 = await client.getPlatformQuotas();
  assert.equal(r3.status, "live");
  assert.equal(r3.data.platform_quotas.length, 2);

  const r4 = await client.getDashboardSnapshotV2({
    granularity: "day",
    start_date: "2026-12-01",
    end_date: "2026-12-09",
    timezone: "America/Sao_Paulo",
  });
  assert.equal(r4.status, "live");
  assert.equal(r4.data.stats.today_tokens, 17000);
  assert.ok(r4.route.includes("granularity=day"));
  assert.ok(r4.route.includes("timezone=America%2FSao_Paulo"));

  const r5 = await client.getDashboardStats();
  assert.equal(r5.status, "live");
  assert.equal(r5.data.today_actual_cost, 0.41);

  const r6 = await client.getDashboardTrend({ granularity: "day", start_date: "2026-12-01", end_date: "2026-12-09" });
  assert.equal(r6.status, "live");
  assert.equal(r6.data.trend.length, 1);

  const r7 = await client.getDashboardModels({ start_date: "2026-12-01", end_date: "2026-12-09" });
  assert.equal(r7.status, "live");
  assert.equal(r7.data.models[0].model, "gpt-5.4");

  const r8 = await client.getUsageStats({ start_date: "2026-12-01", end_date: "2026-12-09" });
  assert.equal(r8.status, "live");
  assert.equal(r8.data.total_requests, 900);

  const r9 = await client.listUsage({
    page: 2,
    page_size: 25,
    api_key_id: 11,
    group_id: 5,
    model: "claude-sonnet-4-6",
    start_date: "2026-12-01",
    end_date: "2026-12-09",
    stream: true,
  });
  assert.equal(r9.status, "live");
  assert.equal(r9.data.items.length, 1);
  assert.ok(r9.route.includes("api_key_id=11"));
  assert.ok(r9.route.includes("group_id=5"));
  assert.ok(r9.route.includes("stream=true"));

  const r10 = await client.listUsageErrors({ page: 1, page_size: 20 });
  assert.equal(r10.status, "live");
  assert.equal(r10.data.items[0].status_code, 429);

  const r11 = await client.listApiKeys({ page: 1, page_size: 50 });
  assert.equal(r11.status, "live");
  assert.equal(r11.data.items[0].name, "chave-producao");

  const r12 = await client.getApiKeysUsage([11]);
  assert.equal(r12.status, "live");
  assert.equal(r12.data.stats["11"].today_actual_cost, 0.41);
  const postCall = calls.find((c) => c.method === "POST");
  assert.deepEqual(JSON.parse(postCall.body), { api_key_ids: [11] });

  const r13 = await client.listAvailableChannels();
  assert.equal(r13.status, "live");
  assert.equal(r13.data[0].platform, "anthropic");

  const r14 = await client.getSubscriptionsSummary();
  assert.equal(r14.status, "live");
  assert.equal(r14.data.subscriptions[0].group_name, "Saldo Claude");

  const r15 = await client.getChannelMonitorV2Snapshot({ window: "24h" });
  assert.equal(r15.status, "live");
  assert.equal(r15.data.overall_health.status, "healthy");

  assert.equal(calls.length, 15, "Todas as 15 rotas devem ter sido invocadas exatamente uma vez");
});

test("T145: estados live -> stale (cache com fetched_at), error (sem cache) e empty (lista vazia)", async () => {
  const storage = createMemoryStorage();
  let mode = "live";
  const t1 = new Date("2026-12-09T03:00:00.000Z");
  const t2 = new Date("2026-12-09T03:12:00.000Z"); // +12 min
  let currentNow = t1;

  const ctx = {
    host: {
      request: async (opts) => {
        if (opts.url.endsWith("/keys")) {
          return okEnvelope({ items: [], total: 0, page: 1, page_size: 20, pages: 0 });
        }
        if (mode === "live") {
          return okEnvelope({ id: 1, username: "maria", email: "m@nm.digital", balance: 42.5 });
        }
        if (mode === "http503") {
          return { status: 503, body: JSON.stringify({ code: 503, message: "service unavailable" }) };
        }
        return { status: 500, body: "internal error" };
      },
    },
  };

  const client = createNexusMindApiClient(ctx, {
    getToken: () => "jwt_abc",
    storage,
    now: () => currentNow,
  });

  // 1. Estado inicial sem cache -> empty
  const initEmpty = createInitialResourceState("/user/profile", "user_profile", storage);
  assert.equal(initEmpty.status, "empty");
  assert.equal(initEmpty.data, null);

  // 2. Chamada live -> grava cache com fetched_at
  const live = await client.getUserProfile();
  assert.equal(live.status, "live");
  assert.equal(live.data.balance, 42.5);
  assert.equal(live.fetched_at, t1.toISOString());
  const cachedRaw = storage.getItem(`${NEXUSMIND_CACHE_PREFIX}user_profile`);
  assert.ok(cachedRaw, "Cache deve ser persistido com NEXUSMIND_CACHE_PREFIX");
  assert.equal(JSON.parse(cachedRaw).fetched_at, t1.toISOString());

  // 3. Estado inicial com cache -> stale preservando fetched_at
  const initStale = createInitialResourceState("/user/profile", "user_profile", storage);
  assert.equal(initStale.status, "stale");
  assert.equal(initStale.data.balance, 42.5);
  assert.equal(initStale.fetched_at, t1.toISOString());

  // 4. Falha HTTP 503 com cache -> stale com erro e idade formatada
  mode = "http503";
  currentNow = t2;
  const stale = await client.getUserProfile();
  assert.equal(stale.status, "stale");
  assert.equal(stale.data.balance, 42.5);
  assert.equal(stale.fetched_at, t1.toISOString());
  assert.equal(stale.error.http_status, 503);
  assert.equal(formatDataAge(stale.fetched_at, t2.getTime()), "há 12 min");
  assert.equal(formatResourceStatusLabel(stale, t2.getTime()), "desatualizado há 12 min · HTTP 503");

  // 5. Falha HTTP 500 sem cache -> error puro (nunca inventa dado)
  const freshStorage = createMemoryStorage();
  const errorClient = createNexusMindApiClient(ctx, {
    getToken: () => "jwt_abc",
    storage: freshStorage,
    now: () => t2,
  });
  mode = "http500";
  const errState = await errorClient.getUserProfile();
  assert.equal(errState.status, "error");
  assert.equal(errState.data, null);
  assert.equal(errState.fetched_at, null);
  assert.equal(errState.error.http_status, 500);
  assert.equal(formatResourceStatusLabel(errState, t2.getTime()), "erro HTTP 500");

  // 6. Lista vazia -> empty
  const emptyKeys = await client.listApiKeys();
  assert.equal(emptyKeys.status, "empty");
  assert.deepEqual(emptyKeys.data.items, []);
  assert.equal(emptyKeys.fetched_at, t2.toISOString());
});

test("T145: fallback MCP dispara SOMENTE em 401/403 com token MCP (mcp_at_* / mcp_*)", async () => {
  assert.equal(isMcpToken("mcp_at_12345"), true);
  assert.equal(isMcpToken("mcp_tok_999"), true);
  assert.equal(isMcpToken("eyJhbGciOiJIUzI1NiJ9.payload.sig"), false);
  assert.equal(isMcpToken(""), false);

  // Caso A: token MCP + REST 401/403 -> aciona as 4 tools MCP mapeadas
  const mcpToolsCalled = [];
  const ctxMcp = {
    host: {
      request: async (opts) => {
        if (opts.url === NEXUSMIND_MCP_ENDPOINT) {
          const reqBody = JSON.parse(opts.body);
          const toolName = reqBody.params.name;
          mcpToolsCalled.push(toolName);
          if (toolName === "user_get_profile") {
            return mcpEnvelope({ id: 7, username: "helton_mcp", email: "h@nm.digital", balance: 777.77 });
          }
          if (toolName === "user_get_dashboard") {
            return mcpEnvelope({
              total_api_keys: 2,
              active_api_keys: 2,
              total_requests: 50,
              total_tokens: 10000,
              total_cost: 0.5,
              total_actual_cost: 0.45,
              today_requests: 5,
              today_tokens: 1000,
              today_cost: 0.05,
              today_actual_cost: 0.04,
            });
          }
          if (toolName === "user_get_usage_stats") {
            return mcpEnvelope({
              total_requests: 50,
              total_tokens: 10000,
              total_cost: 0.5,
              total_actual_cost: 0.45,
            });
          }
          if (toolName === "user_list_usage") {
            return mcpEnvelope({ items: [{ id: 1, model: "gpt-5.4", total_tokens: 100 }], total: 1, page: 1, page_size: 20, pages: 1 });
          }
        }
        // Alterna 401 e 403 na REST
        const status = opts.url.includes("/user/profile") || opts.url.includes("/usage/stats") ? 401 : 403;
        return { status, body: JSON.stringify({ code: status, message: "mcp token not allowed on jwt route" }) };
      },
    },
  };

  const mcpClient = createNexusMindApiClient(ctxMcp, {
    getToken: () => "mcp_at_valid_oauth_token",
    storage: null,
  });

  const p = await mcpClient.getUserProfile();
  const d = await mcpClient.getDashboardStats();
  const s = await mcpClient.getUsageStats({ start_date: "2026-12-01" });
  const u = await mcpClient.listUsage({ page: 1, page_size: 20 });

  assert.equal(p.status, "live");
  assert.equal(p.source, "mcp");
  assert.equal(p.data.balance, 777.77);
  assert.equal(d.status, "live");
  assert.equal(d.source, "mcp");
  assert.equal(d.data.today_tokens, 1000);
  assert.equal(s.status, "live");
  assert.equal(s.source, "mcp");
  assert.equal(u.status, "live");
  assert.equal(u.source, "mcp");
  assert.deepEqual(mcpToolsCalled, [
    "user_get_profile",
    "user_get_dashboard",
    "user_get_usage_stats",
    "user_list_usage",
  ]);

  // Caso B: token MCP + REST 500 -> NÃO aciona MCP
  let mcpCalledOn500 = false;
  const ctx500 = {
    host: {
      request: async (opts) => {
        if (opts.url === NEXUSMIND_MCP_ENDPOINT) mcpCalledOn500 = true;
        return { status: 500, body: JSON.stringify({ code: 500, message: "server error" }) };
      },
    },
  };
  const client500 = createNexusMindApiClient(ctx500, {
    getToken: () => "mcp_at_valid_oauth_token",
    storage: null,
  });
  const res500 = await client500.getUserProfile();
  assert.equal(res500.status, "error");
  assert.equal(res500.error.http_status, 500);
  assert.equal(mcpCalledOn500, false, "Fallback MCP NÃO pode disparar em HTTP 500");

  // Caso C: token JWT comum + REST 401 -> NÃO aciona MCP
  let mcpCalledOnJwt = false;
  const ctxJwt401 = {
    host: {
      request: async (opts) => {
        if (opts.url === NEXUSMIND_MCP_ENDPOINT) mcpCalledOnJwt = true;
        return { status: 401, body: JSON.stringify({ code: 401, message: "jwt expired" }) };
      },
    },
  };
  const clientJwt = createNexusMindApiClient(ctxJwt401, {
    getToken: () => "eyJhbGciOiJIUzI1NiJ9.payload.sig",
    storage: null,
  });
  const resJwt401 = await clientJwt.getUserProfile();
  assert.equal(resJwt401.status, "error");
  assert.equal(resJwt401.error.http_status, 401);
  assert.equal(mcpCalledOnJwt, false, "Fallback MCP NÃO pode disparar com token JWT não-MCP");
});

test("T145: unwrapApiEnvelope trata envelope {code, message, data} e rejeita code !== 0", () => {
  const ok = unwrapApiEnvelope(JSON.stringify({ code: 0, message: "ok", data: { balance: 10 } }), 200);
  assert.equal(ok.ok, true);
  assert.equal(ok.data.balance, 10);

  const bizErr = unwrapApiEnvelope(JSON.stringify({ code: 4001, message: "quota exceeded" }), 200);
  assert.equal(bizErr.ok, false);
  assert.equal(bizErr.error.message, "quota exceeded");

  const httpErr = unwrapApiEnvelope(JSON.stringify({ code: 404, message: "not found" }), 404);
  assert.equal(httpErr.ok, false);
  assert.equal(httpErr.error.http_status, 404);
});

test("T145 GUARDA ANTI-REGRESSÃO: nenhum número fixo de métrica/saldo ou CANONICAL_PROFILE/DASHBOARD em src/", () => {
  const srcDir = path.join(__dirname, "src");
  const files = walkSrcFiles(srcDir);
  assert.ok(files.length > 0, "src/ deve conter arquivos fonte");

  const forbiddenLiterals = [
    "CANONICAL_PROFILE",
    "CANONICAL_DASHBOARD",
    "HeltonFraga01",
    "5413.56",
    "540091754",
    "50078702405",
    "606467",
    "10901.45",
    "127.1M",
    "150.2M",
    "/api/v1/user/dashboard",
  ];

  // Regra estrutural: proíbe fallback numérico literal não-zero em métricas/saldo (ex.: today_tokens ?? 540091754 ou balance ?? 100)
  const metricFallbackRegex =
    /\b(?:today_tokens|today_requests|today_cost|today_actual_cost|total_tokens|total_requests|total_cost|total_actual_cost|balance|active_api_keys|activeApiKeys)\s*(?:\?\?|\|\|)\s*(?:[1-9]\d*(?:\.\d+)?|0\.\d*[1-9]\d*)\b/;

  const violations = [];
  for (const file of files) {
    const rel = path.relative(__dirname, file);
    const content = fs.readFileSync(file, "utf8");
    for (const literal of forbiddenLiterals) {
      if (content.includes(literal)) {
        violations.push(`${rel}: contém literal proibido "${literal}"`);
      }
    }
    const match = content.match(metricFallbackRegex);
    if (match) {
      violations.push(`${rel}: contém fallback numérico proibido "${match[0]}"`);
    }
  }

  assert.deepEqual(
    violations,
    [],
    `Encontrados números/fallbacks fixos proibidos pela T145:\n${violations.join("\n")}`
  );
  assert.equal(NEXUSMIND_API_BASE_URL, "https://nexusmind.digital/api/v1");
});
