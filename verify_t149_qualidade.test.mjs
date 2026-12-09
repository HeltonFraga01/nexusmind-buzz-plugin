import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const _mem = new Map();
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  writable: true,
  value: {
    getItem: (k) => (_mem.has(String(k)) ? _mem.get(String(k)) : null),
    setItem: (k, v) => _mem.set(String(k), String(v)),
    removeItem: (k) => _mem.delete(String(k)),
    clear: () => _mem.clear(),
  },
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pluginUrl = pathToFileURL(path.resolve(__dirname, "plugin.js")).href;
const mod = await import(pluginUrl);

const FIXTURE_COVERAGE = {
  range: "24h",
  start_time: "2026-12-08T02:00:00Z",
  end_time: "2026-12-09T02:00:00Z",
  bucket_seconds: 3600,
  sample_count: 0,
};

const FIXTURE_DIMENSIONS = {
  platforms: [
    { value: "openai", label: "OpenAI", request_count: 0 },
    { value: "anthropic", label: "Anthropic", request_count: 0 },
  ],
  groups: [
    { id: 1, name: "VIP Pro", platform: "openai", request_count: 0 },
    { id: 2, name: "Claude Core", platform: "anthropic", request_count: 0 },
  ],
  models: [
    { value: "gpt-5.4", label: "gpt-5.4", platform: "openai", request_count: 0 },
    { value: "claude-sonnet-4-6", label: "claude-sonnet-4-6", platform: "anthropic", request_count: 0 },
  ],
};

const FIXTURE_SNAPSHOT = {
  config: {
    enabled: true,
    updated_at: "2026-12-09T02:00:00Z",
  },
  coverage: FIXTURE_COVERAGE,
  metrics: {
    request_count: 0,
    success_requests: 0,
    error_requests: 0,
    success_rate: 0.992,
    error_rate: 0.008,
    cache_rate: 0.41,
    ttft: { sample_count: 0, p50_ms: 420, p90_ms: 810, p95_ms: 980, avg_ms: 470 },
    duration: { sample_count: 0, p50_ms: 1450, p90_ms: 2900, p95_ms: 3420, avg_ms: 1620 },
  },
  health: {
    overall: "healthy",
    score: 96,
    error_rate: "healthy",
    ttft: "healthy",
    cache: "healthy",
  },
  trend: [
    {
      bucket: "2026-12-09T01:00:00Z",
      success_rate: 0.992,
      error_rate: 0.008,
      ttft_p50_ms: 420,
      duration_p50_ms: 1450,
    },
  ],
};

const FIXTURE_MODELS = {
  coverage: FIXTURE_COVERAGE,
  items: [
    {
      model: "gpt-5.4",
      platform: "openai",
      metrics: {
        request_count: 0,
        success_requests: 0,
        error_requests: 0,
        success_rate: 0.995,
        error_rate: 0.005,
        cache_rate: 0.52,
        ttft: { sample_count: 0, p50_ms: 380, p90_ms: 700, p95_ms: 890, avg_ms: 410 },
        duration: { sample_count: 0, p50_ms: 1200, p90_ms: 2100, p95_ms: 2650, avg_ms: 1350 },
      },
      health: { overall: "healthy", score: 98, error_rate: "healthy", ttft: "healthy", cache: "healthy" },
    },
    {
      model: "claude-sonnet-4-6",
      platform: "anthropic",
      metrics: {
        request_count: 0,
        success_requests: 0,
        error_requests: 0,
        success_rate: 0.942,
        error_rate: 0.058,
        cache_rate: 0.28,
        ttft: { sample_count: 0, p50_ms: 610, p90_ms: 1120, p95_ms: 1540, avg_ms: 690 },
        duration: { sample_count: 0, p50_ms: 1900, p90_ms: 3400, p95_ms: 4200, avg_ms: 2150 },
      },
      health: { overall: "warning", score: 82, error_rate: "warning", ttft: "healthy", cache: "healthy" },
    },
    {
      model: "gemini-2.5-pro",
      platform: "gemini",
      metrics: {
        request_count: 0,
        success_requests: 0,
        error_requests: 0,
        success_rate: 0,
        error_rate: 0,
        ttft: { sample_count: 0, p50_ms: null, p90_ms: null, p95_ms: null, avg_ms: null },
        duration: { sample_count: 0, p50_ms: null, p90_ms: null, p95_ms: null, avg_ms: null },
      },
      health: { overall: "unknown", score: null, error_rate: "unknown", ttft: "unknown", cache: "unknown" },
    },
  ],
};

const FIXTURE_MATRIX_PLATFORM_MODEL = {
  group_by: "platform_model",
  coverage: FIXTURE_COVERAGE,
  items: [
    {
      platform: "openai",
      model: "gpt-5.4",
      metrics: {
        request_count: 0,
        success_rate: 0.995,
        error_rate: 0.005,
        ttft: { sample_count: 0, p50_ms: 380, p90_ms: 700, p95_ms: 890, avg_ms: 410 },
        duration: { sample_count: 0, p50_ms: 1200, p90_ms: 2100, p95_ms: 2650, avg_ms: 1350 },
      },
      health: { overall: "healthy", score: 98 },
      buckets: [],
    },
    {
      platform: "anthropic",
      model: "claude-sonnet-4-6",
      metrics: {
        request_count: 0,
        success_rate: 0.942,
        error_rate: 0.058,
        ttft: { sample_count: 0, p50_ms: 610, p90_ms: 1120, p95_ms: 1540, avg_ms: 690 },
        duration: { sample_count: 0, p50_ms: 1900, p90_ms: 3400, p95_ms: 4200, avg_ms: 2150 },
      },
      health: { overall: "warning", score: 82 },
      buckets: [],
    },
  ],
};

const FIXTURE_ERRORS = {
  coverage: FIXTURE_COVERAGE,
  items: [
    {
      category: "upstream_429",
      count: 0,
      rate: 0.032,
      ignored: false,
      details: [
        {
          platform: "anthropic",
          model: "claude-sonnet-4-6",
          error_type: "rate_limit_exceeded",
          status_code: 429,
          message: "Upstream rate limit exceeded",
          count: 0,
        },
      ],
    },
    {
      category: "client_cancel",
      count: 0,
      rate: 0.005,
      ignored: true,
    },
  ],
};

function makeMockCtx(responder) {
  const calls = [];
  const ctx = {
    host: {
      request: async (req) => {
        calls.push(req);
        return responder(req, calls.length);
      },
    },
  };
  return { ctx, calls };
}

function createFakeReact() {
  const states = [];
  const refs = [];
  const memos = [];
  let stateIdx = 0;
  let refIdx = 0;
  let memoIdx = 0;
  const effects = [];

  const React = {
    createElement(type, props, ...children) {
      const flat = [];
      for (const ch of children) {
        if (Array.isArray(ch)) flat.push(...ch);
        else flat.push(ch);
      }
      return { type, props: props || {}, children: flat };
    },
    useState(initial) {
      const idx = stateIdx++;
      if (!(idx in states)) {
        states[idx] = typeof initial === "function" ? initial() : initial;
      }
      const setState = (next) => {
        states[idx] = typeof next === "function" ? next(states[idx]) : next;
      };
      return [states[idx], setState];
    },
    useRef(initial) {
      const idx = refIdx++;
      if (!(idx in refs)) refs[idx] = { current: initial };
      return refs[idx];
    },
    useMemo(fn) {
      const idx = memoIdx++;
      memos[idx] = fn();
      return memos[idx];
    },
    useCallback(fn) {
      return fn;
    },
    useEffect(fn) {
      effects.push(fn);
    },
    _resetRender() {
      stateIdx = 0;
      refIdx = 0;
      memoIdx = 0;
      effects.length = 0;
    },
    _flushEffects() {
      const pending = effects.splice(0, effects.length);
      for (const eff of pending) eff();
    },
  };
  return React;
}

function collectText(node) {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(collectText).join(" ");
  if (typeof node === "object") {
    if (typeof node.type === "function") {
      return collectText(node.type({ ...(node.props || {}), children: node.children }));
    }
    if ("children" in node) {
      return (node.children || []).map(collectText).join(" ");
    }
  }
  return "";
}

test("T149: buildChannelMonitorQuery codifica filtros e group_by corretamente", () => {
  const q1 = mod.buildChannelMonitorQuery({ range: "24h" });
  assert.equal(q1, "?range=24h");

  const q2 = mod.buildChannelMonitorQuery(
    { range: "7d", platforms: ["openai"], models: ["gpt-5.4"], group_ids: [1, 2] },
    "platform_group_model"
  );
  const params = new URLSearchParams(q2.replace(/^\?/, ""));
  assert.equal(params.get("range"), "7d");
  assert.equal(params.get("platform"), "openai");
  assert.equal(params.get("model"), "gpt-5.4");
  assert.equal(params.get("group_id"), "1,2");
  assert.equal(params.get("group_by"), "platform_group_model");
});

test("T149: todas as 5 rotas channel-monitor-v2 enviam Authorization Bearer e retornam status live com fixtures Sub2API", async () => {
  localStorage.clear();
  const { ctx, calls } = makeMockCtx((req) => {
    assert.equal(req.headers.Authorization, "Bearer tok-t149-live");
    const u = new URL(req.url);
    if (u.pathname.endsWith("/channel-monitor-v2/dimensions")) {
      return { status: 200, body: JSON.stringify({ code: 0, message: "success", data: FIXTURE_DIMENSIONS }) };
    }
    if (u.pathname.endsWith("/channel-monitor-v2/snapshot")) {
      return { status: 200, body: JSON.stringify({ code: 0, message: "success", data: FIXTURE_SNAPSHOT }) };
    }
    if (u.pathname.endsWith("/channel-monitor-v2/models")) {
      return { status: 200, body: JSON.stringify({ code: 0, message: "success", data: FIXTURE_MODELS }) };
    }
    if (u.pathname.endsWith("/channel-monitor-v2/matrix")) {
      return { status: 200, body: JSON.stringify({ code: 0, message: "success", data: FIXTURE_MATRIX_PLATFORM_MODEL }) };
    }
    if (u.pathname.endsWith("/channel-monitor-v2/errors")) {
      return { status: 200, body: JSON.stringify({ code: 0, message: "success", data: FIXTURE_ERRORS }) };
    }
    throw new Error(`Rota inesperada: ${u.pathname}`);
  });

  const bundle = await mod.fetchChannelMonitorBundle(ctx, "tok-t149-live", { range: "24h" }, "platform_model");
  assert.equal(calls.length, 5);
  assert.equal(bundle.dimensions.status, "live");
  assert.equal(bundle.snapshot.status, "live");
  assert.equal(bundle.models.status, "live");
  assert.equal(bundle.matrix.status, "live");
  assert.equal(bundle.errors.status, "live");
  assert.equal(bundle.models.data.items.length, 3);
  assert.equal(bundle.errors.data.items.length, 2);
  assert.ok(bundle.models.fetched_at, "fetched_at deve estar preenchido");
});

test("T149: estado empty quando API retorna listas vazias sem dados", async () => {
  localStorage.clear();
  const { ctx } = makeMockCtx((req) => {
    const u = new URL(req.url);
    if (u.pathname.endsWith("/models")) {
      return { status: 200, body: JSON.stringify({ code: 0, message: "success", data: { coverage: FIXTURE_COVERAGE, items: [] } }) };
    }
    if (u.pathname.endsWith("/errors")) {
      return { status: 200, body: JSON.stringify({ code: 0, message: "success", data: { coverage: FIXTURE_COVERAGE, items: [] } }) };
    }
    if (u.pathname.endsWith("/matrix")) {
      return { status: 200, body: JSON.stringify({ code: 0, message: "success", data: { group_by: "platform_model", coverage: FIXTURE_COVERAGE, items: [] } }) };
    }
    if (u.pathname.endsWith("/dimensions")) {
      return { status: 200, body: JSON.stringify({ code: 0, message: "success", data: { platforms: [], groups: [], models: [] } }) };
    }
    return { status: 200, body: JSON.stringify({ code: 0, message: "success", data: { coverage: FIXTURE_COVERAGE, trend: [], metrics: {}, health: {} } }) };
  });

  const bundle = await mod.fetchChannelMonitorBundle(ctx, "tok-empty", { range: "90m" });
  assert.equal(bundle.models.status, "empty");
  assert.equal(bundle.errors.status, "empty");
  assert.equal(bundle.matrix.status, "empty");
  assert.equal(bundle.dimensions.status, "empty");
  assert.equal(bundle.snapshot.status, "empty");
});

test("T149: fallback stale usa cache local quando rede/HTTP falha apos uma coleta live", async () => {
  localStorage.clear();
  let shouldFail = false;
  const { ctx } = makeMockCtx(() => {
    if (shouldFail) {
      return { status: 503, body: JSON.stringify({ code: 503, message: "service unavailable" }) };
    }
    return { status: 200, body: JSON.stringify({ code: 0, message: "success", data: FIXTURE_MODELS }) };
  });

  const first = await mod.fetchChannelMonitorModels(ctx, "tok-stale", { range: "7d" });
  assert.equal(first.status, "live");
  assert.equal(first.data.items.length, 3);

  shouldFail = true;
  const second = await mod.fetchChannelMonitorModels(ctx, "tok-stale", { range: "7d" });
  assert.equal(second.status, "stale");
  assert.equal(second.data.items.length, 3);
  assert.ok(second.error && second.error.includes("503"));
  assert.equal(second.fetched_at, first.fetched_at);
});

test("T149: estado error honesto sem cache, com token ausente ou code != 0 da API", async () => {
  localStorage.clear();
  const { ctx: noCallCtx, calls } = makeMockCtx(() => {
    throw new Error("Nao deveria chamar host.request sem token");
  });

  const missingTok = await mod.fetchChannelMonitorModels(noCallCtx, "", { range: "24h" });
  assert.equal(missingTok.status, "error");
  assert.equal(missingTok.data, null);
  assert.equal(calls.length, 0);

  const { ctx: apiErrCtx } = makeMockCtx(() => ({
    status: 200,
    body: JSON.stringify({ code: 401, message: "token expired" }),
  }));
  const apiErr = await mod.fetchChannelMonitorErrors(apiErrCtx, "tok-expired", { range: "30d" });
  assert.equal(apiErr.status, "error");
  assert.equal(apiErr.data, null);
  assert.ok(apiErr.error && apiErr.error.includes("token expired"));
});

test("T149: zero numeros inventados — latencias e taxas null/indefinidas formatam como travessao", () => {
  assert.equal(mod.rateToPercent(0.995), 99.5);
  assert.equal(mod.rateToPercent(null), null);
  assert.equal(mod.rateToPercent(undefined), null);
  assert.equal(mod.formatAvailabilityPct(0.995), "99.5%");
  assert.equal(mod.formatAvailabilityPct(null), "—");
  assert.equal(mod.formatErrorRatePct(0.058), "5.80%");
  assert.equal(mod.formatErrorRatePct(undefined), "—");
  assert.equal(mod.formatLatencyMs(420), "420ms");
  assert.equal(mod.formatLatencyMs(2650), "2.65s");
  assert.equal(mod.formatLatencyMs(null), "—");
  assert.equal(mod.formatLatencyMs(undefined), "—");
});

test("T149: mergeModelsWithQualityBench une metricas reais com benchmark local de tool-calling", () => {
  const qualityBench = {
    "gpt-5.4": {
      model: "gpt-5.4",
      group: "nexusmind_openai",
      status: "ok",
      qualityScore: 95,
      toolCallOk: true,
      jsonOk: true,
      instructionOk: true,
      latencyMs: 640,
      testedAt: "2026-12-09T01:30:00Z",
    },
    "claude-sonnet-4-6": {
      model: "claude-sonnet-4-6",
      group: "nexusmind_anthropic",
      status: "error",
      qualityScore: 30,
      toolCallOk: false,
      jsonOk: true,
      instructionOk: false,
      latencyMs: 1200,
      errorMsg: "tool_calls ausente",
      testedAt: "2026-12-09T01:25:00Z",
    },
    "local-only-bench-model": {
      model: "local-only-bench-model",
      group: "nexusmind_local",
      status: "ok",
      qualityScore: 88,
      toolCallOk: true,
      jsonOk: true,
      instructionOk: true,
      latencyMs: 500,
      testedAt: "2026-12-09T01:10:00Z",
    },
  };

  const merged = mod.mergeModelsWithQualityBench(FIXTURE_MODELS.items, qualityBench);
  const gpt = merged.find((r) => r.model === "gpt-5.4");
  const claude = merged.find((r) => r.model === "claude-sonnet-4-6");
  const gemini = merged.find((r) => r.model === "gemini-2.5-pro");
  const benchOnly = merged.find((r) => r.model === "local-only-bench-model");

  assert.ok(gpt, "gpt-5.4 deve existir");
  assert.equal(gpt.availabilityPct, 99.5);
  assert.equal(gpt.ttftP50Ms, 380);
  assert.equal(gpt.ttftP95Ms, 890);
  assert.equal(gpt.durationP50Ms, 1200);
  assert.equal(gpt.durationP95Ms, 2650);
  assert.equal(gpt.bench.toolCallOk, true);
  assert.equal(gpt.bench.qualityScore, 95);

  assert.ok(claude, "claude-sonnet-4-6 deve existir");
  assert.equal(claude.bench.toolCallOk, false);
  assert.equal(claude.bench.qualityScore, 30);

  assert.ok(gemini, "gemini-2.5-pro deve existir sem inventar numeros");
  assert.equal(gemini.availabilityPct, null);
  assert.equal(gemini.durationP50Ms, null);
  assert.equal(gemini.durationP95Ms, null);
  assert.equal(gemini.bench, null);

  assert.ok(benchOnly, "modelo presente apenas no bench local tambem aparece com metricas reais nulas");
  assert.equal(benchOnly.hasGatewayData, false);
  assert.equal(benchOnly.availabilityPct, null);
  assert.equal(benchOnly.bench.toolCallOk, true);
});

test("T149: buildChannelModelMatrixGrid pivoteia matriz canal x modelo para platform_model e platform_group_model", () => {
  const grid1 = mod.buildChannelModelMatrixGrid(FIXTURE_MATRIX_PLATFORM_MODEL);
  assert.deepEqual(grid1.models, ["claude-sonnet-4-6", "gpt-5.4"]);
  assert.deepEqual(grid1.channels, ["anthropic", "openai"]);
  const openaiCell = grid1.cells["openai"]?.["gpt-5.4"];
  assert.ok(openaiCell);
  assert.equal(openaiCell.metrics.success_rate, 0.995);

  const groupMatrix = {
    group_by: "platform_group_model",
    coverage: FIXTURE_COVERAGE,
    items: [
      {
        platform: "openai",
        group_id: 1,
        group_name: "VIP Pro",
        model: "gpt-5.4",
        metrics: {
          request_count: 0,
          success_rate: 0.999,
          ttft: { sample_count: 0, p50_ms: 300, p95_ms: 600 },
          duration: { sample_count: 0, p50_ms: 1000, p95_ms: 2000 },
        },
        health: { overall: "healthy", score: 99 },
        buckets: [],
      },
    ],
  };
  const grid2 = mod.buildChannelModelMatrixGrid(groupMatrix);
  assert.deepEqual(grid2.channels, ["openai · VIP Pro"]);
  assert.deepEqual(grid2.models, ["gpt-5.4"]);
});

test("T149: QualityTab renderiza lista de modelos, coluna Tool-calling, filtro de periodo, matriz e erros com fixtures offline", async () => {
  localStorage.clear();
  const React = createFakeReact();
  const { ctx } = makeMockCtx((req) => {
    const u = new URL(req.url);
    if (u.pathname.endsWith("/dimensions")) {
      return { status: 200, body: JSON.stringify({ code: 0, message: "success", data: FIXTURE_DIMENSIONS }) };
    }
    if (u.pathname.endsWith("/snapshot")) {
      return { status: 200, body: JSON.stringify({ code: 0, message: "success", data: FIXTURE_SNAPSHOT }) };
    }
    if (u.pathname.endsWith("/models")) {
      return { status: 200, body: JSON.stringify({ code: 0, message: "success", data: FIXTURE_MODELS }) };
    }
    if (u.pathname.endsWith("/matrix")) {
      return { status: 200, body: JSON.stringify({ code: 0, message: "success", data: FIXTURE_MATRIX_PLATFORM_MODEL }) };
    }
    if (u.pathname.endsWith("/errors")) {
      return { status: 200, body: JSON.stringify({ code: 0, message: "success", data: FIXTURE_ERRORS }) };
    }
    return { status: 404, body: "{}" };
  });
  ctx.react = React;

  const QualityTab = mod.createQualityTabComponent(ctx);
  const qualityBench = {
    "gpt-5.4": {
      model: "gpt-5.4",
      group: "nexusmind_openai",
      status: "ok",
      qualityScore: 95,
      toolCallOk: true,
      jsonOk: true,
      instructionOk: true,
      latencyMs: 640,
      testedAt: "2026-12-09T01:30:00Z",
    },
  };

  React._resetRender();
  QualityTab({ token: "tok-render-test", qualityBench });
  React._flushEffects();
  await new Promise((r) => setTimeout(r, 25));

  React._resetRender();
  const tree = QualityTab({ token: "tok-render-test", qualityBench });
  const text = collectText(tree);

  assert.ok(text.includes("Qualidade"), "deve exibir titulo Qualidade");
  assert.ok(text.includes("90 min") && text.includes("24 h") && text.includes("7 dias") && text.includes("30 dias"), "deve exibir filtro de periodo 90m/24h/7d/30d");
  assert.ok(text.includes("Tool-calling"), "deve exibir coluna Tool-calling");
  assert.ok(text.includes("gpt-5.4"), "deve listar modelo gpt-5.4");
  assert.ok(text.includes("claude-sonnet-4-6"), "deve listar modelo claude-sonnet-4-6");
  assert.ok(text.includes("99.5%"), "deve exibir disponibilidade real formatada");
  assert.ok(text.includes("upstream_429"), "deve listar categoria de erro recente real");
  assert.ok(text.includes("Ao vivo"), "deve indicar estado honesto Ao vivo");
});

test("T149: QualityTab usa tokens nativos do Buzz sem hex fixo fora dos estados semanticos ok/warn/error", () => {
  const src = fs.readFileSync(path.resolve(__dirname, "src/views/QualityTab.tsx"), "utf8");
  assert.ok(src.includes("var(--bg-panel)"), "deve usar var(--bg-panel)");
  assert.ok(src.includes("var(--text-secondary)"), "deve usar var(--text-secondary)");
  assert.ok(src.includes("var(--border-primary)"), "deve usar var(--border-primary)");
  assert.ok(src.includes("tabular-nums"), "deve usar tabular-nums para colunas numericas");

  const hexMatches = src.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
  const allowedSemantic = new Set(["#22c55e", "#f59e0b", "#ef4444"]);
  const forbidden = hexMatches.filter((h) => !allowedSemantic.has(h.toLowerCase()));
  assert.deepEqual(forbidden, [], `Hex fixo nao semantico encontrado em QualityTab.tsx: ${forbidden.join(", ")}`);
});
