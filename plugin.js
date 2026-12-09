const LOCAL_ROUTER_HOST = "127.0.0.1";
const LOCAL_ROUTER_PORT = 4199;
const LOCAL_ROUTER_BASE_URL$1 = `http://${LOCAL_ROUTER_HOST}:${LOCAL_ROUTER_PORT}`;
const LOCAL_ROUTER_TELEMETRY_PATH = "~/.buzz/.scratch/router-telemetry.jsonl";
function parseJsonSafe(raw) {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
async function runRouterCliArgs(ctx, cliArgs) {
  var _a;
  if (!((_a = ctx == null ? void 0 : ctx.host) == null ? void 0 : _a.spawn)) {
    throw new Error("ctx.host.spawn indisponível neste runtime.");
  }
  const pyCode = [
    "import os, sys, subprocess",
    "script = os.path.expanduser('~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/local_router.py')",
    `cmd = [sys.executable, script] + ${JSON.stringify(cliArgs)}`,
    "res = subprocess.run(cmd, capture_output=True, text=True)",
    "print(res.stdout or res.stderr)",
    "sys.exit(res.returncode)"
  ].join("\n");
  let stdout = "";
  const proc = await ctx.host.spawn("python", {
    args: [pyCode],
    onStdout: (chunk) => {
      stdout += chunk;
    }
  });
  const code = Number(await proc.exited);
  return { code, stdout: stdout.trim() };
}
async function getRouterHealth(ctx) {
  try {
    const { stdout } = await runRouterCliArgs(ctx, ["--health-json"]);
    const wrap = parseJsonSafe(stdout);
    const data = wrap == null ? void 0 : wrap.body;
    if ((wrap == null ? void 0 : wrap.ok) && (wrap == null ? void 0 : wrap.status) === 200 && (data == null ? void 0 : data.ok)) {
      return {
        online: true,
        service: data.service,
        version: data.version || "2.0",
        pid: data.pid,
        uptime_sec: data.uptime_sec,
        stats: data.stats,
        open_circuits: data.open_circuits || {},
        open_provider_circuits: data.open_provider_circuits || {},
        vip_sticky_policy: data.vip_sticky_policy,
        discovery_report: data.discovery_report || null,
        manualTierGroups: Array.isArray(data.manualTierGroups) ? data.manualTierGroups : [],
        tierFallbackGroups: data.tierFallbackGroups || {}
      };
    }
    return {
      online: false,
      open_circuits: {},
      open_provider_circuits: {},
      tierFallbackGroups: {},
      error: (wrap == null ? void 0 : wrap.error) || "Roteador local offline na porta 4199"
    };
  } catch (err) {
    return {
      online: false,
      open_circuits: {},
      open_provider_circuits: {},
      tierFallbackGroups: {},
      error: (err == null ? void 0 : err.message) || "Roteador local offline na porta 4199"
    };
  }
}
async function getRouterMetrics(ctx) {
  var _a;
  try {
    const { stdout } = await runRouterCliArgs(ctx, ["--metrics-json"]);
    const wrap = parseJsonSafe(stdout);
    const data = wrap == null ? void 0 : wrap.body;
    if ((wrap == null ? void 0 : wrap.ok) && (wrap == null ? void 0 : wrap.status) === 200 && (data == null ? void 0 : data.ok)) {
      return {
        online: true,
        window_size: Number(data.window_size || 0),
        ok_count: Number(data.ok_count || 0),
        failed_count: Number(data.failed_count || 0),
        success_rate_pct: Number(data.success_rate_pct ?? 100),
        hops_recovered: Number(data.hops_recovered || 0),
        p50_latency_ms: Number(data.p50_latency_ms || 0),
        by_tier: data.by_tier || {},
        by_model: data.by_model || {},
        absorbed_errors: data.absorbed_errors || {},
        open_circuits: data.open_circuits || {},
        open_provider_circuits: data.open_provider_circuits || {},
        recent_events: Array.isArray(data.recent_events) ? data.recent_events : []
      };
    }
  } catch {
  }
  if (typeof ((_a = ctx == null ? void 0 : ctx.host) == null ? void 0 : _a.readFile) === "function") {
    for (const p of [
      LOCAL_ROUTER_TELEMETRY_PATH,
      "/Users/heltonfraga/.buzz/.scratch/router-telemetry.jsonl"
    ]) {
      try {
        const raw = await ctx.host.readFile(p);
        if (!raw) continue;
        const text = typeof raw === "string" ? raw : new TextDecoder().decode(raw);
        const lines = text.split("\n").filter((l) => l.trim().length > 0).slice(-300);
        const events = [];
        for (const l of lines) {
          const parsed = parseJsonSafe(l);
          if (parsed) events.push(parsed);
        }
        const okCount = events.filter((e) => Number(e.status) === 200).length;
        const hops = events.filter((e) => Number(e.status) === 200 && Number(e.hop) > 0).length;
        const lats = events.map((e) => Number(e.latency_ms || 0)).filter((n) => n > 0).sort((a, b) => a - b);
        const p50 = lats.length > 0 ? lats[Math.floor(lats.length / 2)] : 0;
        const byTier = {};
        const byModel = {};
        const absorbed = {};
        for (const ev of events) {
          const t = String(ev.requested_model || "unknown");
          byTier[t] = (byTier[t] || 0) + 1;
          if (ev.actual_model) {
            const mk = `${ev.actual_model} (${ev.provider || "nexusmind"})`;
            byModel[mk] = (byModel[mk] || 0) + 1;
          }
          for (const fa of ev.failed_attempts || []) {
            const ak = `${fa.model} HTTP ${fa.status}`;
            absorbed[ak] = (absorbed[ak] || 0) + 1;
          }
        }
        return {
          online: false,
          window_size: events.length,
          ok_count: okCount,
          failed_count: events.length - okCount,
          success_rate_pct: events.length > 0 ? Math.round(okCount / events.length * 1e4) / 100 : 100,
          hops_recovered: hops,
          p50_latency_ms: p50,
          by_tier: byTier,
          by_model: byModel,
          absorbed_errors: absorbed,
          open_circuits: {},
          open_provider_circuits: {},
          recent_events: events.slice(-20).reverse()
        };
      } catch {
      }
    }
  }
  return {
    online: false,
    window_size: 0,
    ok_count: 0,
    failed_count: 0,
    success_rate_pct: 100,
    hops_recovered: 0,
    p50_latency_ms: 0,
    by_tier: {},
    by_model: {},
    absorbed_errors: {},
    open_circuits: {},
    open_provider_circuits: {},
    recent_events: []
  };
}
async function resetRouterCircuits(ctx) {
  try {
    const { stdout } = await runRouterCliArgs(ctx, ["--reset-circuits"]);
    const wrap = parseJsonSafe(stdout);
    const data = wrap == null ? void 0 : wrap.body;
    if ((wrap == null ? void 0 : wrap.ok) && (wrap == null ? void 0 : wrap.status) === 200 && (data == null ? void 0 : data.ok)) {
      return {
        ok: true,
        message: `Circuitos limpos: ${data.models_cleared ?? 0} modelo(s) e ${data.providers_cleared ?? 0} provedor(es).`
      };
    }
    return { ok: false, message: (wrap == null ? void 0 : wrap.error) || "Falha ao limpar circuitos." };
  } catch (err) {
    return { ok: false, message: (err == null ? void 0 : err.message) || "Roteador local não respondeu." };
  }
}
async function startOrRestartLocalRouter(ctx) {
  try {
    const { code } = await runRouterCliArgs(ctx, ["--start-daemon"]);
    if (code !== 0) {
      return { ok: false, message: `Falha ao iniciar roteador (exit ${code}).` };
    }
    await new Promise((r) => setTimeout(r, 900));
    const health = await getRouterHealth(ctx);
    if (health.online) {
      return {
        ok: true,
        message: `Roteador Local v${health.version || "2.0"} ativo na porta ${LOCAL_ROUTER_PORT} (PID ${health.pid || "-"}).`
      };
    }
    return {
      ok: false,
      message: "Processo disparado, mas /health ainda não respondeu. Verifique ~/.buzz/.scratch/local-router.log."
    };
  } catch (err) {
    return { ok: false, message: `Erro ao iniciar roteador: ${(err == null ? void 0 : err.message) || String(err)}` };
  }
}
async function stopLocalRouter(ctx) {
  try {
    const { code } = await runRouterCliArgs(ctx, ["--stop-daemon"]);
    return code === 0 ? { ok: true, message: "Roteador local parado." } : { ok: false, message: `Falha ao parar roteador (exit ${code}).` };
  } catch (err) {
    return { ok: false, message: `Erro ao parar roteador: ${(err == null ? void 0 : err.message) || String(err)}` };
  }
}
async function registerRouterProviderViaPlugin(ctx) {
  try {
    const { code, stdout } = await runRouterCliArgs(ctx, ["--register-provider"]);
    if (code === 0) {
      return { ok: true, message: "Provedor nexusmind_router registrado no Goose e no Pi." };
    }
    return { ok: false, message: `Falha ao registrar provedor (exit ${code}): ${stdout.slice(0, 140)}` };
  } catch (err) {
    return { ok: false, message: `Erro ao registrar provedor: ${(err == null ? void 0 : err.message) || String(err)}` };
  }
}
async function runRouterDiscoveryEval(ctx, options = {}) {
  try {
    const cliArgs = ["--discover-and-eval", "--max-models", String(options.maxModels ?? 80)];
    if (options.force) cliArgs.push("--force");
    const { code, stdout } = await runRouterCliArgs(ctx, cliArgs);
    const parsed = parseJsonSafe(stdout);
    if (code === 0 && (parsed == null ? void 0 : parsed.ok)) {
      return {
        ok: true,
        report: parsed,
        message: `Descoberta 4 APIs concluída: ${parsed.totalCatalog4Apis ?? 0} modelos no catálogo, ${parsed.activeCandidates ?? 0} ativos, ${parsed.approvedCount ?? 0} aprovados (${parsed.autoApprovedCount ?? 0} Auto · ${parsed.vipApprovedCount ?? 0} VIP).`
      };
    }
    return { ok: false, message: `Falha na descoberta/eval (exit ${code}): ${stdout.slice(0, 140)}` };
  } catch (err) {
    return { ok: false, message: `Erro ao descobrir/testar modelos: ${(err == null ? void 0 : err.message) || String(err)}` };
  }
}
async function installRouterLaunchAgent(ctx) {
  try {
    const { code, stdout } = await runRouterCliArgs(ctx, ["--install-launchagent"]);
    const parsed = parseJsonSafe(stdout);
    if (code === 0 && (parsed == null ? void 0 : parsed.ok)) {
      return {
        ok: true,
        message: parsed.loaded ? `LaunchAgent instalado e ativo (${parsed.label}). Sobrevive a reinícios do Mac.` : `Plist gravado em ${parsed.plist_path}. Execute launchctl bootstrap se necessário.`
      };
    }
    return { ok: false, message: `Falha ao instalar LaunchAgent (exit ${code}).` };
  } catch (err) {
    return { ok: false, message: `Erro ao instalar LaunchAgent: ${(err == null ? void 0 : err.message) || String(err)}` };
  }
}
async function testRouterTier(ctx, tierId) {
  const t0 = Date.now();
  try {
    const { stdout } = await runRouterCliArgs(ctx, ["--probe-tier", tierId]);
    const wrap = parseJsonSafe(stdout);
    const headers = (wrap == null ? void 0 : wrap.headers) || {};
    return {
      tier: tierId,
      ok: Boolean((wrap == null ? void 0 : wrap.ok) && (wrap == null ? void 0 : wrap.status) === 200),
      status: Number((wrap == null ? void 0 : wrap.status) || 0),
      actualModel: headers["x-nexusmind-actual-model"] || null,
      provider: headers["x-nexusmind-provider"] || null,
      hop: Number(headers["x-nexusmind-fallback-hop"] || 0),
      latencyMs: Number((wrap == null ? void 0 : wrap.latency_ms) || Date.now() - t0),
      error: (wrap == null ? void 0 : wrap.ok) ? void 0 : String((wrap == null ? void 0 : wrap.error) || `HTTP ${(wrap == null ? void 0 : wrap.status) || "ERR"}`).slice(0, 140)
    };
  } catch (err) {
    return {
      tier: tierId,
      ok: false,
      status: 0,
      actualModel: null,
      provider: null,
      hop: 0,
      latencyMs: Date.now() - t0,
      error: (err == null ? void 0 : err.message) || "Falha de comunicação com roteador local"
    };
  }
}
async function probeQualityTierViaRouter(ctx, tierId) {
  const t0 = Date.now();
  const { stdout } = await runRouterCliArgs(ctx, ["--probe-quality-tier", tierId]);
  const wrap = parseJsonSafe(stdout);
  if (!wrap || typeof wrap !== "object") {
    return {
      ok: false,
      status: 0,
      body: null,
      headers: {},
      latencyMs: Date.now() - t0,
      error: stdout ? stdout.slice(0, 180) : "Resposta inválida do roteador local"
    };
  }
  return {
    ok: Boolean(wrap.ok && Number(wrap.status) >= 200 && Number(wrap.status) < 300),
    status: Number(wrap.status || 0),
    body: wrap.body,
    headers: wrap.headers || {},
    latencyMs: Number(wrap.latency_ms || Date.now() - t0),
    error: wrap.error ? String(wrap.error) : void 0
  };
}
async function saveManualTierLadder(ctx, groupKey, entries) {
  try {
    const { code, stdout } = await runRouterCliArgs(ctx, [
      "--set-tier-ladder",
      groupKey,
      JSON.stringify(entries)
    ]);
    const parsed = parseJsonSafe(stdout);
    if (code === 0 && (parsed == null ? void 0 : parsed.ok)) {
      return {
        ok: true,
        message: `Escada manual salva para ${groupKey} (${entries.length} modelo${entries.length === 1 ? "" : "s"}). Roteador atualizado ao vivo.`
      };
    }
    return { ok: false, message: (parsed == null ? void 0 : parsed.error) || `Falha ao salvar escada (exit ${code}): ${stdout.slice(0, 140)}` };
  } catch (err) {
    return { ok: false, message: `Erro ao salvar escada manual: ${(err == null ? void 0 : err.message) || String(err)}` };
  }
}
async function clearManualTierLadder(ctx, groupKey) {
  try {
    const { code, stdout } = await runRouterCliArgs(ctx, ["--clear-tier-ladder", groupKey]);
    const parsed = parseJsonSafe(stdout);
    if (code === 0 && (parsed == null ? void 0 : parsed.ok)) {
      return {
        ok: true,
        message: `Tier ${groupKey} restaurado para ordenação automática.`
      };
    }
    return { ok: false, message: (parsed == null ? void 0 : parsed.error) || `Falha ao restaurar tier (exit ${code}).` };
  } catch (err) {
    return { ok: false, message: `Erro ao restaurar tier: ${(err == null ? void 0 : err.message) || String(err)}` };
  }
}
async function qualifyModelForTier(ctx, modelId, providerId) {
  try {
    const { code, stdout } = await runRouterCliArgs(ctx, ["--qualify-model", modelId, providerId]);
    const parsed = parseJsonSafe(stdout);
    if (code === 0 && (parsed == null ? void 0 : parsed.ok)) {
      return {
        ok: true,
        model: String(parsed.model || modelId),
        provider: String(parsed.provider || providerId),
        online: Boolean(parsed.online),
        toolCallOk: Boolean(parsed.toolCallOk),
        schemaFidelity: Number(parsed.schemaFidelity || 0),
        evalApproved: Boolean(parsed.evalApproved),
        evalScore: Number(parsed.evalScore || 0),
        tierScores: parsed.tierScores || {},
        latencyMs: typeof parsed.latencyMs === "number" ? parsed.latencyMs : null,
        policyState: parsed.policyState,
        qualifiedTiers: Array.isArray(parsed.qualifiedTiers) ? parsed.qualifiedTiers : [],
        error: parsed.error || null,
        testedAt: parsed.testedAt
      };
    }
    return {
      ok: false,
      model: modelId,
      provider: providerId,
      online: false,
      toolCallOk: false,
      schemaFidelity: 0,
      evalApproved: false,
      evalScore: 0,
      latencyMs: null,
      qualifiedTiers: [],
      error: (parsed == null ? void 0 : parsed.error) || `Falha na qualificação (exit ${code}): ${stdout.slice(0, 120)}`
    };
  } catch (err) {
    return {
      ok: false,
      model: modelId,
      provider: providerId,
      online: false,
      toolCallOk: false,
      schemaFidelity: 0,
      evalApproved: false,
      evalScore: 0,
      latencyMs: null,
      qualifiedTiers: [],
      error: (err == null ? void 0 : err.message) || "Erro ao executar teste de qualificação"
    };
  }
}
const VIP_TIER_GROUP_MAP = {
  "tier/vip-iris": "group/vip-iris",
  "tier/diretoria": "group/vip-leadership"
};
const CONTROL_PLANE_PATHS = [
  "~/.buzz/.scratch/model-control-plane.json",
  "/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"
];
const LOCAL_STORAGE_VIP_POLICY_KEY = "nexusmind_vip_policy_v1";
const SHARED_ROUTING_POLICY_PATH = "/Users/heltonfraga/.buzz/.scratch/nexusmind-routing-policy.json";
const DEFAULT_VIP_MODELS = [
  "gpt-6.1-terra",
  "claude-sonnet-4-6",
  "claude-sonnet-5-5",
  "claude-opus-4-6",
  "claude-opus-4-6-thinking",
  "claude-opus-5-5"
];
const DEFAULT_VIP_AGENT_PATTERNS = [
  "OrgFy Iris",
  "OrgFy Bento",
  "Conselho *"
];
const DEFAULT_VIP_FALLBACK_CHAIN = [
  "claude-sonnet-4-6",
  "claude-sonnet-5-5",
  "claude-opus-4-6",
  "gpt-6.1-terra"
];
const DEFAULT_VIP_POLICY = {
  version: 1,
  vipModels: [...DEFAULT_VIP_MODELS],
  blockedModels: [],
  vipAgentPatterns: [...DEFAULT_VIP_AGENT_PATTERNS],
  vipFallbackChain: [...DEFAULT_VIP_FALLBACK_CHAIN],
  autoProtectAnthropic: true,
  explicitAutoOverrides: []
};
function normalizeId(value) {
  return String(value || "").trim().toLowerCase();
}
function uniqueStrings(list) {
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const item of list) {
    const clean = String(item || "").trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}
function isDefaultVipModelId(modelId, groupId) {
  const m = normalizeId(modelId);
  if (!m) return false;
  if (groupId === "nexusmind_anthropic") return true;
  return m === "gpt-6.1-terra" || m.startsWith("claude-opus") || m.startsWith("claude-sonnet-5") || m === "claude-sonnet-4-6" || m.startsWith("gpt-6") || m.startsWith("gpt-5");
}
function loadVipPolicy() {
  var _a, _b, _c, _d;
  try {
    const raw = (_b = (_a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _a.getItem) == null ? void 0 : _b.call(_a, LOCAL_STORAGE_VIP_POLICY_KEY);
    if (!raw) {
      const legacyBlocked = [];
      try {
        const rawPol = (_d = (_c = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _c.getItem) == null ? void 0 : _d.call(_c, "nexusmind_routing_policy");
        if (rawPol) {
          const parsedPol = JSON.parse(rawPol);
          if (Array.isArray(parsedPol == null ? void 0 : parsedPol.autoAssignBlocked)) {
            legacyBlocked.push(...parsedPol.autoAssignBlocked.map(String));
          }
        }
      } catch {
      }
      return {
        ...DEFAULT_VIP_POLICY,
        blockedModels: uniqueStrings(legacyBlocked)
      };
    }
    const parsed = JSON.parse(raw);
    return {
      version: 1,
      vipModels: Array.isArray(parsed == null ? void 0 : parsed.vipModels) ? uniqueStrings(parsed.vipModels) : [...DEFAULT_VIP_MODELS],
      blockedModels: Array.isArray(parsed == null ? void 0 : parsed.blockedModels) ? uniqueStrings(parsed.blockedModels) : [],
      vipAgentPatterns: Array.isArray(parsed == null ? void 0 : parsed.vipAgentPatterns) && parsed.vipAgentPatterns.length > 0 ? uniqueStrings([...parsed.vipAgentPatterns, "OrgFy Bento"]) : [...DEFAULT_VIP_AGENT_PATTERNS],
      vipFallbackChain: Array.isArray(parsed == null ? void 0 : parsed.vipFallbackChain) && parsed.vipFallbackChain.length > 0 ? uniqueStrings(parsed.vipFallbackChain) : [...DEFAULT_VIP_FALLBACK_CHAIN],
      autoProtectAnthropic: (parsed == null ? void 0 : parsed.autoProtectAnthropic) !== false,
      explicitAutoOverrides: Array.isArray(parsed == null ? void 0 : parsed.explicitAutoOverrides) ? uniqueStrings(parsed.explicitAutoOverrides) : []
    };
  } catch {
    return { ...DEFAULT_VIP_POLICY };
  }
}
async function saveVipPolicy(ctx, cfg, disabledModels) {
  var _a, _b, _c, _d;
  const clean = {
    version: 1,
    vipModels: uniqueStrings(cfg.vipModels || []),
    blockedModels: uniqueStrings(cfg.blockedModels || []),
    vipAgentPatterns: uniqueStrings(cfg.vipAgentPatterns || DEFAULT_VIP_AGENT_PATTERNS),
    vipFallbackChain: uniqueStrings(cfg.vipFallbackChain || DEFAULT_VIP_FALLBACK_CHAIN),
    autoProtectAnthropic: cfg.autoProtectAnthropic !== false,
    explicitAutoOverrides: uniqueStrings(cfg.explicitAutoOverrides || [])
  };
  let resolvedDisabled = Array.isArray(disabledModels) ? uniqueStrings(disabledModels) : [];
  if (!Array.isArray(disabledModels)) {
    try {
      const rawDis = (_b = (_a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _a.getItem) == null ? void 0 : _b.call(_a, "nexusmind_disabled_models");
      if (rawDis) {
        const parsedDis = JSON.parse(rawDis);
        if (Array.isArray(parsedDis)) resolvedDisabled = uniqueStrings(parsedDis.map(String));
      }
    } catch {
    }
  }
  try {
    (_d = (_c = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _c.setItem) == null ? void 0 : _d.call(_c, LOCAL_STORAGE_VIP_POLICY_KEY, JSON.stringify(clean));
  } catch {
  }
  const payloadObj = {
    updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    vipModels: clean.vipModels,
    blockedModels: uniqueStrings([...clean.blockedModels, ...resolvedDisabled]),
    disabledModels: resolvedDisabled,
    vipPolicy: clean
  };
  const serialized = JSON.stringify(payloadObj, null, 2) + "\n";
  const host = ctx == null ? void 0 : ctx.host;
  let wrote = false;
  if (typeof (host == null ? void 0 : host.writeFile) === "function") {
    try {
      await host.writeFile(SHARED_ROUTING_POLICY_PATH, serialized);
      wrote = true;
    } catch {
    }
  }
  if (!wrote && typeof (host == null ? void 0 : host.spawn) === "function") {
    try {
      const pyScript = [
        "import os",
        "path = os.path.expanduser('~/.buzz/.scratch/nexusmind-routing-policy.json')",
        "os.makedirs(os.path.dirname(path), exist_ok=True)",
        `data = ${JSON.stringify(serialized)}`,
        "tmp = path + '.tmp'",
        "with open(tmp, 'w', encoding='utf-8') as f: f.write(data)",
        "os.replace(tmp, path)"
      ].join("\n");
      const proc = await host.spawn("python", { args: [pyScript] });
      await proc.exited;
    } catch {
    }
  }
}
function isVipAgent(agentNameOrKey, cfg = DEFAULT_VIP_POLICY) {
  const target = normalizeId(agentNameOrKey);
  if (!target) return false;
  for (const rawPattern of cfg.vipAgentPatterns || DEFAULT_VIP_AGENT_PATTERNS) {
    const pat = normalizeId(rawPattern);
    if (!pat) continue;
    if (pat.endsWith("*")) {
      const prefix = pat.slice(0, -1).trim();
      if (prefix && (target.startsWith(prefix) || target.includes(prefix))) return true;
    } else if (target === pat || target.includes(pat)) {
      return true;
    }
  }
  return false;
}
function getModelAccessMode(modelId, groupId, cfg, disabledModels) {
  const m = normalizeId(modelId);
  if (!m) return "blocked";
  if ((disabledModels || []).some((d) => normalizeId(d) === m)) {
    return "blocked";
  }
  if ((cfg.blockedModels || []).some((b) => normalizeId(b) === m)) {
    return "blocked";
  }
  if ((cfg.explicitAutoOverrides || []).some((a) => normalizeId(a) === m)) {
    return "auto";
  }
  if ((cfg.vipModels || []).some((v) => normalizeId(v) === m)) {
    return "vip";
  }
  if (cfg.autoProtectAnthropic && groupId === "nexusmind_anthropic") {
    return "vip";
  }
  return "auto";
}
function setModelAccessMode(cfg, modelId, mode) {
  const target = normalizeId(modelId);
  const strip = (arr) => (arr || []).filter((x) => normalizeId(x) !== target);
  const nextVip = strip(cfg.vipModels);
  const nextBlocked = strip(cfg.blockedModels);
  const nextAutoOverrides = strip(cfg.explicitAutoOverrides);
  if (mode === "vip") {
    nextVip.push(modelId);
  } else if (mode === "blocked") {
    nextBlocked.push(modelId);
  } else {
    nextAutoOverrides.push(modelId);
  }
  return {
    ...cfg,
    vipModels: uniqueStrings(nextVip),
    blockedModels: uniqueStrings(nextBlocked),
    explicitAutoOverrides: uniqueStrings(nextAutoOverrides)
  };
}
function applyQuickVipPreset(cfg, catalogModels) {
  let next = {
    ...cfg,
    autoProtectAnthropic: true,
    vipModels: uniqueStrings([...cfg.vipModels, ...DEFAULT_VIP_MODELS])
  };
  for (const m of catalogModels || []) {
    if (isDefaultVipModelId(m.id, m.primaryGroup)) {
      next = setModelAccessMode(next, m.id, "vip");
    }
  }
  return next;
}
function toggleVipAgent(cfg, agentName) {
  const clean = String(agentName || "").trim();
  if (!clean) return cfg;
  const target = normalizeId(clean);
  const existsExact = (cfg.vipAgentPatterns || []).some((p) => normalizeId(p) === target);
  if (existsExact) {
    return {
      ...cfg,
      vipAgentPatterns: cfg.vipAgentPatterns.filter((p) => normalizeId(p) !== target)
    };
  }
  return {
    ...cfg,
    vipAgentPatterns: uniqueStrings([...cfg.vipAgentPatterns, clean])
  };
}
function normalizeLadderEntries(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const model = String(item.model || "").trim();
    const provider = String(item.provider || "").trim() || "nexusmind_openai";
    if (!model) continue;
    const key = `${model.toLowerCase()}::${provider.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      model,
      provider,
      ...typeof item.score === "number" ? { score: item.score } : {},
      ...typeof item.manual === "boolean" ? { manual: item.manual } : {}
    });
  }
  return out;
}
function extractVipLaddersFromControlPlane(cp) {
  const groups = (cp && typeof cp === "object" ? cp.tierFallbackGroups : null) || {};
  return {
    "tier/vip-iris": normalizeLadderEntries(groups["group/vip-iris"]),
    "tier/diretoria": normalizeLadderEntries(groups["group/vip-leadership"]),
    manualTierGroups: Array.isArray(cp == null ? void 0 : cp.manualTierGroups) ? cp.manualTierGroups.map(String) : [],
    updatedAt: typeof (cp == null ? void 0 : cp.updatedAt) === "string" ? cp.updatedAt : void 0
  };
}
function applyVipLaddersToControlPlane(cp, groupKey, entries) {
  const base = cp && typeof cp === "object" ? { ...cp } : {};
  const existingGroups = base.tierFallbackGroups && typeof base.tierFallbackGroups === "object" ? { ...base.tierFallbackGroups } : {};
  const normalized = normalizeLadderEntries(entries).map((e) => ({
    ...e,
    manual: true
  }));
  existingGroups[groupKey] = normalized;
  const manualGroups = new Set(
    Array.isArray(base.manualTierGroups) ? base.manualTierGroups.map(String) : []
  );
  manualGroups.add(groupKey);
  return {
    ...base,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    manualTierGroups: Array.from(manualGroups),
    tierFallbackGroups: existingGroups
  };
}
function parseVipLadderInput(rawText, resolveProvider) {
  const tokens = String(rawText || "").split(/[,\n]+/).map((s) => s.trim()).filter(Boolean);
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const token of tokens) {
    let model = token;
    let provider = "";
    const parenMatch = token.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
    if (parenMatch) {
      model = parenMatch[1].trim();
      provider = parenMatch[2].trim();
    } else if (token.includes("@") && !token.startsWith("@")) {
      const [mPart, pPart] = token.split("@", 2);
      model = mPart.trim();
      provider = pPart.trim();
    }
    if (!model) continue;
    if (!provider) {
      provider = String(resolveProvider(model) || "nexusmind_openai").trim();
    }
    if (!provider.startsWith("nexusmind_")) {
      provider = `nexusmind_${provider}`;
    }
    const key = model.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ model, provider, manual: true });
  }
  return out;
}
async function readControlPlaneRaw(ctx) {
  const host = ctx == null ? void 0 : ctx.host;
  if (typeof (host == null ? void 0 : host.readFile) === "function") {
    for (const p of CONTROL_PLANE_PATHS) {
      try {
        const raw = await host.readFile(p);
        if (!raw) continue;
        const txt = typeof raw === "string" ? raw : new TextDecoder().decode(raw);
        const parsed = JSON.parse(txt);
        if (parsed && typeof parsed === "object") return parsed;
      } catch {
      }
    }
  }
  if (typeof (host == null ? void 0 : host.spawn) === "function") {
    try {
      const py = [
        "import os",
        "p = os.path.expanduser('~/.buzz/.scratch/model-control-plane.json')",
        "print(open(p, 'r', encoding='utf-8').read()) if os.path.exists(p) else print('')"
      ].join("\n");
      let stdout = "";
      const proc = await host.spawn("python", {
        args: [py],
        onStdout: (chunk) => {
          stdout += chunk;
        }
      });
      await proc.exited;
      const trimmed = stdout.trim();
      if (trimmed) {
        const parsed = JSON.parse(trimmed);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch {
    }
  }
  return null;
}
async function loadVipLaddersFromControlPlane(ctx) {
  const cp = await readControlPlaneRaw(ctx);
  if (!cp) return null;
  return extractVipLaddersFromControlPlane(cp);
}
async function saveVipLadderToControlPlane(ctx, tierId, entries) {
  const groupKey = VIP_TIER_GROUP_MAP[tierId];
  const clean = normalizeLadderEntries(entries).map((e) => ({
    model: e.model,
    provider: e.provider
  }));
  if (clean.length === 0) {
    return { ok: false, message: `Informe ao menos 1 modelo para ${tierId}.`, groupKey };
  }
  const host = ctx == null ? void 0 : ctx.host;
  if (typeof (host == null ? void 0 : host.spawn) === "function") {
    const res = await saveManualTierLadder(ctx, groupKey, clean);
    return { ok: res.ok, message: res.message, groupKey };
  }
  if (typeof (host == null ? void 0 : host.writeFile) === "function") {
    try {
      const existing = await readControlPlaneRaw(ctx) || {};
      const updated = applyVipLaddersToControlPlane(existing, groupKey, clean);
      await host.writeFile(CONTROL_PLANE_PATHS[1], JSON.stringify(updated, null, 2) + "\n");
      return {
        ok: true,
        message: `Escada ${tierId} (${groupKey}) gravada em model-control-plane.json (${clean.length} modelos).`,
        groupKey
      };
    } catch (err) {
      return { ok: false, message: `Erro ao gravar model-control-plane.json: ${(err == null ? void 0 : err.message) || err}`, groupKey };
    }
  }
  return { ok: false, message: "Host indisponível para gravar model-control-plane.json.", groupKey };
}
const DECISION_CONTEXT_MAX_CHARS = 48e3;
function sliceDecisionContext(state, maxChars = DECISION_CONTEXT_MAX_CHARS) {
  const raw = String(state ?? "");
  const limit = Math.max(256, Math.floor(Number(maxChars) || DECISION_CONTEXT_MAX_CHARS));
  if (raw.length <= limit) return raw;
  const markerTemplate = (omitted2) => `

[... ${omitted2} caracteres centrais omitidos para respeitar o limite de ${limit} chars ...]

`;
  const probeMarker = markerTemplate(raw.length);
  const available = Math.max(64, limit - probeMarker.length);
  const headLen = Math.floor(available * 0.4);
  const tailLen = available - headLen;
  const omitted = Math.max(0, raw.length - headLen - tailLen);
  const marker = markerTemplate(omitted);
  const combined = raw.slice(0, headLen) + marker + raw.slice(raw.length - tailLen);
  return combined.length <= limit ? combined : combined.slice(0, limit);
}
function isFreeModel$1(modelId) {
  const m = String(modelId || "").trim().toLowerCase();
  return m.includes(":free") || m.includes("-free") || m.includes("/free") || m.endsWith("free") || m.startsWith("pol/") || m.startsWith("pollinations/");
}
function isUnsupportedAgentModel(modelId) {
  const m = String(modelId || "").trim().toLowerCase();
  if (!m) return true;
  return m === "haiku" || m === "flash" || m === "nex-n2-pro" || m === "grok-4.5" || m === "grok-4.5-latest" || m.startsWith("pol/") || m.startsWith("pollinations/") || m.includes("pol/community/") || m.includes("pollinations/community/") || m.includes("gemini-3.8-flash-medium") || m.includes("gemini-4-hydrogen-medium") || m.includes("mistral-large-4-1t-a52b") || m.includes("gemini-3-pro-low") || m.includes("gemini-3-pro-high") || m.includes("claude-sonnet-5-5") || m.includes("claude-opus-5-5") || m.includes("minimax-m3.1-flash") || m.startsWith("auto/") || m.includes("tab_flash") || m.includes("tab_jump") || m.includes("autocomplete") || m.includes("fim-") || m.includes("embedding") || m.includes("rerank") || m.includes("whisper") || m.includes("tts") || m.includes("imagen") || m.includes("-image") || m.includes("dall-e") || m.includes("moderation") || m.includes("safety-guard") || m.endsWith(":batch");
}
function scoreModelForTier(modelId, tier) {
  const m = String(modelId || "").toLowerCase();
  let capability = 55;
  let tierMatch = 50;
  if (/(opus|gpt-5|gpt-6|claude-sonnet-5|claude-opus-5|gemini-3\.?5?-pro|gemini-2\.5-pro|grok-4\.5)/.test(m)) {
    capability = 92;
  } else if (/(claude-sonnet-4-6|sonnet|deepseek-r1|deepseek-v3|qwen3-coder|mistral-large|grok-4|codestral)/.test(m)) {
    capability = 84;
  } else if (/(gemini-3\.8-flash|gemini-2\.5-flash|haiku|flash|devstral|nemotron|kimi)/.test(m)) {
    capability = 74;
  } else if (/(mini|lite|nano|8b|7b|3b)/.test(m)) {
    capability = 58;
  }
  if (tier === "decision" || tier === "tier1_fast") {
    if (/(flash|haiku|mini|fast|lite|gemma|devstral)/.test(m)) tierMatch = 95;
    else if (/(sonnet|mistral-large)/.test(m)) tierMatch = 70;
    else if (/(opus|thinking|r1)/.test(m)) tierMatch = 35;
  } else if (tier === "tier2_balanced") {
    if (/(claude-sonnet-4-6|sonnet|mistral-large|gemini-3\.8-flash-medium|grok-4|qwen3-coder)/.test(m)) tierMatch = 95;
    else if (/(pro|opus|flash)/.test(m)) tierMatch = 75;
  } else if (tier === "tier3_frontier") {
    if (/(opus|gpt-5|gpt-6|claude-sonnet-5|gemini-3\.?5?-pro|grok-4\.5)/.test(m)) tierMatch = 98;
    else if (/(sonnet-4-6|thinking|reasoning|mistral-large)/.test(m)) tierMatch = 82;
    else if (/(nano|tiny|mini|lite)/.test(m)) tierMatch = 25;
  } else if (tier === "reasoning") {
    if (/(thinking|reasoning|r1|opus-4-6|opus-5|o3|gpt-5)/.test(m)) tierMatch = 98;
    else if (/(sonnet|pro|grok-4)/.test(m)) tierMatch = 75;
  }
  return { capability, tierMatch };
}
function getDisabledModels() {
  var _a, _b;
  try {
    const raw = (_b = (_a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _a.getItem) == null ? void 0 : _b.call(_a, "nexusmind_disabled_models");
    if (!raw) return /* @__PURE__ */ new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map((x) => String(x))) : /* @__PURE__ */ new Set();
  } catch {
    return /* @__PURE__ */ new Set();
  }
}
async function pingModel(ctx, modelId, group) {
  const host = ctx == null ? void 0 : ctx.host;
  if (typeof (host == null ? void 0 : host.request) !== "function") {
    return { online: false, latencyMs: null, error: "ctx.host.request indisponível" };
  }
  const isAnthropic = group.platformKey === "anthropic" || group.id === "nexusmind_anthropic";
  const url = isAnthropic ? "https://api.nexusmind.digital/v1/messages" : "https://api.nexusmind.digital/v1/chat/completions";
  const headers = isAnthropic ? {
    "x-api-key": group.defaultKey,
    Authorization: `Bearer ${group.defaultKey}`,
    "anthropic-version": "2023-06-01",
    "Content-Type": "application/json",
    "User-Agent": "BuzzDesktop/NexusMindRouter"
  } : {
    Authorization: `Bearer ${group.defaultKey}`,
    "Content-Type": "application/json",
    "User-Agent": "BuzzDesktop/NexusMindRouter"
  };
  const t0 = Date.now();
  try {
    const probeBody = isAnthropic ? {
      model: modelId,
      messages: [{ role: "user", content: "ok" }],
      max_tokens: 16,
      tools: [{ name: "ping", description: "healthcheck", input_schema: { type: "object", properties: {} } }]
    } : {
      model: modelId,
      messages: [{ role: "user", content: "ok" }],
      max_tokens: 5,
      tools: [{ type: "function", function: { name: "ping", description: "healthcheck", parameters: { type: "object", properties: {} } } }]
    };
    const res = await host.request({
      url,
      method: "POST",
      headers,
      body: JSON.stringify(probeBody),
      timeoutMs: 9e3
    });
    const latencyMs = Date.now() - t0;
    if ((res == null ? void 0 : res.status) >= 200 && (res == null ? void 0 : res.status) < 300) {
      return { online: true, latencyMs };
    }
    return { online: false, latencyMs, error: `HTTP ${(res == null ? void 0 : res.status) ?? "err"}` };
  } catch (err) {
    return { online: false, latencyMs: Date.now() - t0, error: String((err == null ? void 0 : err.message) || err).slice(0, 100) };
  }
}
async function selectBestModelByTier(ctx, groups, input = {}) {
  var _a, _b;
  const tier = input.tier || "tier2_balanced";
  let savedPolicy = {};
  try {
    const rawPol = (_b = (_a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _a.getItem) == null ? void 0 : _b.call(_a, "nexusmind_routing_policy");
    if (rawPol) savedPolicy = JSON.parse(rawPol) || {};
  } catch {
  }
  const isVip = Boolean(input.is_vip);
  const preferFree = isVip ? false : input.prefer_free !== void 0 ? Boolean(input.prefer_free) : Boolean(savedPolicy.forceFree);
  const avoidFree = isVip ? true : input.avoid_free !== false && !preferFree;
  const maxProbes = Math.max(1, Math.min(8, Number(input.max_probes || 5)));
  const disabled = getDisabledModels();
  const blockedAuto = new Set((savedPolicy.autoAssignBlocked || []).map((x) => String(x || "").trim().toLowerCase()).filter(Boolean));
  const excluded = /* @__PURE__ */ new Set([
    ...(input.exclude_models || []).map((x) => String(x || "").trim().toLowerCase()).filter(Boolean),
    ...blockedAuto
  ]);
  const host = ctx == null ? void 0 : ctx.host;
  const catalog = /* @__PURE__ */ new Map();
  if (typeof (host == null ? void 0 : host.request) === "function") {
    await Promise.all(
      Object.values(groups).filter((grp) => Boolean(grp.defaultKey)).map(async (grp) => {
        try {
          const res = await host.request({
            url: "https://api.nexusmind.digital/v1/models",
            method: "GET",
            headers: {
              Authorization: `Bearer ${grp.defaultKey}`,
              "User-Agent": "BuzzDesktop/NexusMindRouter"
            },
            timeoutMs: 8e3
          });
          if ((res == null ? void 0 : res.status) >= 200 && (res == null ? void 0 : res.status) < 300 && (res == null ? void 0 : res.body)) {
            const parsed = JSON.parse(res.body);
            for (const m of Array.isArray(parsed == null ? void 0 : parsed.data) ? parsed.data : []) {
              const mid = String((m == null ? void 0 : m.id) || "").trim();
              if (!mid || isUnsupportedAgentModel(mid) || disabled.has(mid) || excluded.has(mid.toLowerCase()) || catalog.has(mid)) continue;
              catalog.set(mid, { id: mid, group: grp });
            }
          }
        } catch {
        }
      })
    );
  }
  if (catalog.size === 0) {
    for (const grp of Object.values(groups)) {
      if (!disabled.has(grp.defaultModel) && !excluded.has(grp.defaultModel.toLowerCase())) {
        catalog.set(grp.defaultModel, { id: grp.defaultModel, group: grp });
      }
    }
  }
  let pool = Array.from(catalog.values());
  if (preferFree) {
    const freeOnly = pool.filter((c) => isFreeModel$1(c.id));
    if (freeOnly.length > 0) pool = freeOnly;
  } else if (avoidFree) {
    const paidOnly = pool.filter((c) => !isFreeModel$1(c.id));
    if (paidOnly.length > 0) pool = paidOnly;
  }
  const preRanked = pool.map((item) => {
    const { capability, tierMatch } = scoreModelForTier(item.id, tier);
    const preScore = tierMatch * 0.65 + capability * 0.35;
    return { ...item, capability, tierMatch, preScore };
  }).sort((a, b) => b.preScore - a.preScore).slice(0, maxProbes);
  const probed = await Promise.all(
    preRanked.map(async (cand) => {
      const ping = await pingModel(ctx, cand.id, cand.group);
      const latencyWeight = tier === "decision" || tier === "tier1_fast" ? 8 : 3.5;
      const latencyPenalty = ping.latencyMs !== null ? Math.min(35, ping.latencyMs / 1e3 * latencyWeight) : 35;
      const combinedScore = ping.online ? Number((cand.preScore - latencyPenalty).toFixed(2)) : -1;
      return {
        model: cand.id,
        group: cand.group.id,
        platform: cand.group.platformKey,
        tierMatch: cand.tierMatch,
        capabilityScore: cand.capability,
        latencyMs: ping.latencyMs,
        combinedScore,
        online: ping.online,
        isFree: isFreeModel$1(cand.id),
        error: ping.error
      };
    })
  );
  probed.sort((a, b) => {
    if (a.online !== b.online) return a.online ? -1 : 1;
    if (b.combinedScore !== a.combinedScore) return b.combinedScore - a.combinedScore;
    return (a.latencyMs ?? 999999) - (b.latencyMs ?? 999999);
  });
  const winner = probed.find((p) => p.online) || null;
  return {
    ok: Boolean(winner),
    tier,
    selectedModel: (winner == null ? void 0 : winner.model) || null,
    selectedGroup: (winner == null ? void 0 : winner.group) || null,
    selectedPlatform: (winner == null ? void 0 : winner.platform) || null,
    selectedLatencyMs: (winner == null ? void 0 : winner.latencyMs) ?? null,
    selectedScore: (winner == null ? void 0 : winner.combinedScore) ?? null,
    candidatesTested: probed.length,
    ranking: probed,
    message: winner ? `Melhor modelo para '${tier}': ${winner.model} (${winner.group}, ${winner.latencyMs}ms, score ${winner.combinedScore}).` : `Nenhum dos ${probed.length} modelos testados respondeu HTTP 200 para '${tier}'.`
  };
}
async function applyBestModelToAgent(ctx, groups, input) {
  var _a, _b, _c;
  const isVip = input.is_vip ?? isVipAgent(input.agente, loadVipPolicy());
  const selection = await selectBestModelByTier(ctx, groups, { ...input, is_vip: isVip });
  if (!selection.ok || !selection.selectedModel) {
    return { ...selection, applied: false, agentKey: null, previousModel: null };
  }
  const agentsApi = ctx == null ? void 0 : ctx.agents;
  const snap = ((_a = agentsApi == null ? void 0 : agentsApi.snapshot) == null ? void 0 : _a.call(agentsApi)) || {};
  const allAgents = [...snap.running || [], ...snap.agents || []];
  const q = String(input.agente || "").trim().toLowerCase();
  const target = allAgents.find(
    (a) => String((a == null ? void 0 : a.key) || "").toLowerCase() === q || String((a == null ? void 0 : a.name) || "").toLowerCase() === q || String((a == null ? void 0 : a.name) || "").toLowerCase().includes(q)
  );
  if (!target || typeof (agentsApi == null ? void 0 : agentsApi.save) !== "function") {
    return {
      ...selection,
      applied: false,
      agentKey: (target == null ? void 0 : target.key) || null,
      previousModel: ((_b = target == null ? void 0 : target.config) == null ? void 0 : _b.model) || null,
      message: `${selection.message} (Agente '${input.agente}' não encontrado ou ctx.agents.save indisponível).`
    };
  }
  const previousModel = ((_c = target == null ? void 0 : target.config) == null ? void 0 : _c.model) || null;
  const nextCfg = {
    ...target.config && typeof target.config === "object" ? target.config : {},
    model: selection.selectedModel,
    provider: selection.selectedGroup || "nexusmind_antigravity"
  };
  await agentsApi.save(target.key, { config: nextCfg });
  return {
    ...selection,
    applied: true,
    agentKey: target.key,
    previousModel,
    message: `Agente '${target.name || target.key}' atualizado de '${previousModel || "padrão"}' para '${selection.selectedModel}' (${selection.selectedGroup}, ${selection.selectedLatencyMs}ms).`
  };
}
const DECISIONS_CONFIG_STORAGE_KEY = "nexusmind_decisions_config_v1";
const DECISIONS_CONFIG_DISK_PATH = "/Users/heltonfraga/.buzz/.scratch/nexusmind-decisions-config.json";
function readDecisionsConfig(defaultModel) {
  var _a, _b;
  const defaults = {
    primaryModel: "claude-sonnet-4-6",
    fallbackModels: ["claude-sonnet-5-5", "gemini-2.5-flash", "gemini-3.8-flash-medium"],
    autoRankFallback: true
  };
  try {
    const raw = (_b = (_a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _a.getItem) == null ? void 0 : _b.call(_a, DECISIONS_CONFIG_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    const rawPrimary = String((parsed == null ? void 0 : parsed.primaryModel) || "").trim();
    const primary = rawPrimary && !isUnsupportedAgentModel(rawPrimary) ? rawPrimary : defaults.primaryModel;
    const rawFallbacks = Array.isArray(parsed == null ? void 0 : parsed.fallbackModels) ? parsed.fallbackModels.map((x) => String(x || "").trim()).filter((x) => Boolean(x) && !isUnsupportedAgentModel(x) && x !== "gpt-6.1-terra" && x !== "grok-4.1-fast") : [];
    const fallbacks = rawFallbacks.length > 0 ? rawFallbacks : defaults.fallbackModels;
    const autoRankFallback = (parsed == null ? void 0 : parsed.autoRankFallback) !== false;
    return { primaryModel: primary, fallbackModels: fallbacks, autoRankFallback };
  } catch {
    return defaults;
  }
}
function saveDecisionsConfig(ctx, cfg) {
  var _a, _b;
  try {
    (_b = (_a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _a.setItem) == null ? void 0 : _b.call(_a, DECISIONS_CONFIG_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
  }
  try {
    const host = ctx == null ? void 0 : ctx.host;
    if (typeof (host == null ? void 0 : host.writeFile) === "function") {
      void host.writeFile(DECISIONS_CONFIG_DISK_PATH, JSON.stringify(cfg, null, 2));
    }
  } catch {
  }
}
function resolveGroupForModel(modelId, groups, fallbackGroup) {
  const m = String(modelId || "").toLowerCase();
  const values = Object.values(groups);
  const findByPlatform = (platform) => values.find((g) => g.platformKey === platform && g.defaultKey) || values.find((g) => g.platformKey === platform);
  if (m.includes("grok")) {
    const g = groups.nexusmind_grok || findByPlatform("grok");
    if (g) return g;
  }
  if (m.includes("claude")) {
    const g = groups.nexusmind_anthropic || findByPlatform("anthropic");
    if (g) return g;
  }
  if (m.includes("antigravity") || m.includes("thinking") || m.includes("-high") || m.includes("-medium") || m.includes("-low")) {
    const g = groups.nexusmind_antigravity || findByPlatform("antigravity");
    if (g) return g;
  }
  if (m.includes("gemini")) {
    const g = groups.nexusmind_gemini || findByPlatform("gemini") || groups.nexusmind_antigravity || findByPlatform("antigravity");
    if (g) return g;
  }
  if (groups.nexusmind_openai) return groups.nexusmind_openai;
  return values.find((g) => Boolean(g.defaultKey)) || fallbackGroup;
}
function getKnownDecisionModels(groups) {
  var _a, _b, _c, _d;
  const set = /* @__PURE__ */ new Set();
  for (const grp of Object.values(groups)) {
    if ((grp == null ? void 0 : grp.defaultModel) && !isUnsupportedAgentModel(grp.defaultModel)) set.add(grp.defaultModel);
  }
  for (const seed of [
    "gemini-2.5-flash",
    "gemini-3.8-flash-medium",
    "claude-sonnet-4-6",
    "claude-sonnet-5-5"
  ]) {
    set.add(seed);
  }
  try {
    const rawRank = (_b = (_a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _a.getItem) == null ? void 0 : _b.call(_a, "nexusmind_model_ranking");
    if (rawRank) {
      const parsed = JSON.parse(rawRank);
      for (const m of Array.isArray(parsed == null ? void 0 : parsed.models) ? parsed.models : []) {
        if ((m == null ? void 0 : m.model) && !isUnsupportedAgentModel(m.model) && (m == null ? void 0 : m.online) !== false && !(m == null ? void 0 : m.isDisabled) && !isFreeModel$1(m.model)) {
          set.add(String(m.model));
        }
      }
    }
  } catch {
  }
  try {
    const rawCached = (_d = (_c = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _c.getItem) == null ? void 0 : _d.call(_c, "nexusmind_cached_models");
    if (rawCached) {
      const parsed = JSON.parse(rawCached);
      for (const m of Array.isArray(parsed) ? parsed : []) {
        if ((m == null ? void 0 : m.id) && !isUnsupportedAgentModel(m.id) && !isFreeModel$1(m.id)) set.add(String(m.id));
      }
    }
  } catch {
  }
  return Array.from(set);
}
function getRankingFallbackModels() {
  var _a, _b;
  try {
    const rawRank = (_b = (_a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _a.getItem) == null ? void 0 : _b.call(_a, "nexusmind_model_ranking");
    if (!rawRank) return [];
    const parsed = JSON.parse(rawRank);
    if (!Array.isArray(parsed == null ? void 0 : parsed.models)) return [];
    return parsed.models.filter((m) => (m == null ? void 0 : m.model) && (m == null ? void 0 : m.online) !== false && !(m == null ? void 0 : m.isDisabled) && !isFreeModel$1(m.model)).slice(0, 6).map((m) => String(m.model));
  } catch {
    return [];
  }
}
function createNexusMindDecisionProvider(ctx, groups) {
  const fastGroup = groups.nexusmind_antigravity || Object.values(groups)[0];
  const defaultModel = (fastGroup == null ? void 0 : fastGroup.defaultModel) || "gemini-3.8-flash-medium";
  const listeners = /* @__PURE__ */ new Set();
  const notifyListeners = () => {
    for (const fn of Array.from(listeners)) {
      try {
        fn();
      } catch {
      }
    }
  };
  const React = ctx == null ? void 0 : ctx.react;
  const SettingsComponent = (React == null ? void 0 : React.createElement) ? function NexusMindDecisionsSettings() {
    const h = React.createElement;
    const [cfg, setCfg] = React.useState(() => readDecisionsConfig());
    const [fallbackInput, setFallbackInput] = React.useState(
      () => readDecisionsConfig().fallbackModels.join(", ")
    );
    const [savedMsg, setSavedMsg] = React.useState("");
    const [pingState, setPingState] = React.useState({
      busy: false,
      text: ""
    });
    const knownModels = React.useMemo(() => getKnownDecisionModels(groups), []);
    const applySave = (nextCfg, note) => {
      setCfg(nextCfg);
      setFallbackInput(nextCfg.fallbackModels.join(", "));
      saveDecisionsConfig(ctx, nextCfg);
      notifyListeners();
      setSavedMsg(note);
    };
    const handleSaveClick = () => {
      const cleanPrimary = String(cfg.primaryModel || "").trim() || defaultModel;
      const cleanFallbacks = fallbackInput.split(/[,\n]+/).map((s) => s.trim()).filter((s) => Boolean(s) && s.toLowerCase() !== cleanPrimary.toLowerCase());
      applySave(
        {
          primaryModel: cleanPrimary,
          fallbackModels: Array.from(new Set(cleanFallbacks)),
          autoRankFallback: cfg.autoRankFallback
        },
        `Salvo: ${cleanPrimary} (+ ${cleanFallbacks.length} fallback${cleanFallbacks.length === 1 ? "" : "s"})`
      );
    };
    const handlePickBestAuto = async () => {
      setPingState({ busy: true, text: "Testando modelos mais rápidos no NexusMind..." });
      try {
        const best = await selectBestModelByTier(ctx, groups, { tier: "decision", max_probes: 5 });
        if (best.ok && best.selectedModel) {
          const otherOnline = best.ranking.filter((r) => r.online && r.model !== best.selectedModel).map((r) => r.model);
          const nextFallbacks = Array.from(/* @__PURE__ */ new Set([...otherOnline, ...cfg.fallbackModels])).filter(
            (m) => m !== best.selectedModel
          );
          applySave(
            { primaryModel: best.selectedModel, fallbackModels: nextFallbacks.slice(0, 5), autoRankFallback: true },
            `Auto-selecionado: ${best.selectedModel} (${best.selectedLatencyMs}ms)`
          );
          setPingState({ busy: false, ok: true, text: `Online: ${best.selectedModel} (${best.selectedLatencyMs}ms)` });
        } else {
          setPingState({ busy: false, ok: false, text: best.message });
        }
      } catch (err) {
        setPingState({ busy: false, ok: false, text: `Erro ao testar: ${(err == null ? void 0 : err.message) || err}` });
      }
    };
    const handleTestPrimary = async () => {
      const mdl = String(cfg.primaryModel || "").trim() || defaultModel;
      const grp = resolveGroupForModel(mdl, groups, fastGroup);
      setPingState({ busy: true, text: `Pingando ${mdl} via ${grp.id}...` });
      const res = await pingModel(ctx, mdl, grp);
      setPingState({
        busy: false,
        ok: res.online,
        text: res.online ? `OK · ${mdl} respondeu em ${res.latencyMs}ms (${grp.id})` : `FALHA · ${mdl} (${res.error || "indisponível"}) — failover automático entrará em ação se ocorrer em produção.`
      });
    };
    const inputStyle = {
      width: "100%",
      boxSizing: "border-box",
      padding: "8px 10px",
      borderRadius: "6px",
      border: "1px solid rgba(255,255,255,0.16)",
      backgroundColor: "rgba(0,0,0,0.28)",
      color: "#f3f4f6",
      fontSize: "12px",
      fontFamily: "monospace"
    };
    return h(
      "div",
      {
        style: {
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          padding: "14px",
          borderRadius: "10px",
          border: "1px solid rgba(255,255,255,0.12)",
          backgroundColor: "rgba(255,255,255,0.03)",
          maxWidth: "560px",
          width: "100%",
          boxSizing: "border-box"
        }
      },
      h(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "6px" } },
        h("label", { style: { fontSize: "12px", fontWeight: "600", color: "#e5e7eb" } }, "Modelo Principal (Customizável)"),
        h("input", {
          type: "text",
          value: cfg.primaryModel,
          placeholder: "Ex.: gemini-3.8-flash-medium, gpt-6.1-terra, claude-sonnet-5-5",
          onChange: (e) => {
            setSavedMsg("");
            setCfg({ ...cfg, primaryModel: e.target.value });
          },
          style: inputStyle
        }),
        h(
          "select",
          {
            value: knownModels.includes(cfg.primaryModel) ? cfg.primaryModel : "",
            onChange: (e) => {
              if (e.target.value) {
                setSavedMsg("");
                setCfg({ ...cfg, primaryModel: e.target.value });
              }
            },
            style: { ...inputStyle, cursor: "pointer" }
          },
          h("option", { value: "" }, "— Escolher da lista do NexusMind Gateway —"),
          ...knownModels.map((m) => h("option", { key: m, value: m }, m))
        )
      ),
      h(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "6px" } },
        h(
          "label",
          { style: { fontSize: "12px", fontWeight: "600", color: "#e5e7eb" } },
          "Cadeia de Fallback Automático (separados por vírgula)"
        ),
        h("input", {
          type: "text",
          value: fallbackInput,
          placeholder: "gpt-6.1-terra, claude-sonnet-5-5, grok-4.1-fast",
          onChange: (e) => {
            setSavedMsg("");
            setFallbackInput(e.target.value);
          },
          style: inputStyle
        })
      ),
      h(
        "label",
        { style: { display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "#cbd5e1", cursor: "pointer" } },
        h("input", {
          type: "checkbox",
          checked: cfg.autoRankFallback,
          onChange: (e) => {
            setSavedMsg("");
            setCfg({ ...cfg, autoRankFallback: Boolean(e.target.checked) });
          }
        }),
        "Usar Ranking NexusMind automaticamente como failover se principal + fallbacks falharem"
      ),
      h(
        "div",
        { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
        h(
          "button",
          {
            type: "button",
            onClick: handleSaveClick,
            style: {
              padding: "7px 14px",
              borderRadius: "6px",
              border: "none",
              backgroundColor: "#10b981",
              color: "#000",
              fontSize: "12px",
              fontWeight: "700",
              cursor: "pointer"
            }
          },
          "Salvar Modelo"
        ),
        h(
          "button",
          {
            type: "button",
            onClick: handleTestPrimary,
            disabled: pingState.busy,
            style: {
              padding: "7px 12px",
              borderRadius: "6px",
              border: "1px solid rgba(56,189,248,0.45)",
              backgroundColor: "rgba(56,189,248,0.12)",
              color: "#38bdf8",
              fontSize: "12px",
              fontWeight: "600",
              cursor: pingState.busy ? "wait" : "pointer"
            }
          },
          pingState.busy ? "Testando..." : "Testar Modelo"
        ),
        h(
          "button",
          {
            type: "button",
            onClick: handlePickBestAuto,
            disabled: pingState.busy,
            style: {
              padding: "7px 12px",
              borderRadius: "6px",
              border: "1px solid rgba(255,255,255,0.16)",
              backgroundColor: "rgba(255,255,255,0.06)",
              color: "#e5e7eb",
              fontSize: "12px",
              fontWeight: "600",
              cursor: pingState.busy ? "wait" : "pointer"
            }
          },
          "⚡ Auto (Melhor Online)"
        )
      ),
      savedMsg && h("div", { style: { fontSize: "11px", color: "#34d399", fontFamily: "monospace" } }, savedMsg),
      pingState.text && h(
        "div",
        {
          style: {
            fontSize: "11px",
            color: pingState.ok === false ? "#fca5a5" : pingState.ok === true ? "#34d399" : "#93c5fd",
            fontFamily: "monospace"
          }
        },
        pingState.text
      )
    );
  } : void 0;
  return {
    id: "nexusmind-fast",
    label: "NexusMind Fast Decisions",
    description: "Modelo customizável via NexusMind Gateway com fallback automático para Attention e roteamento OrgFy.",
    order: 5,
    status: () => (fastGroup == null ? void 0 : fastGroup.defaultKey) ? "ready" : "needs-setup",
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    ...SettingsComponent ? { Settings: SettingsComponent } : {},
    decide: async (request, options) => {
      var _a;
      const host = ctx == null ? void 0 : ctx.host;
      if (typeof (host == null ? void 0 : host.request) !== "function") {
        return { outcome: "failed", reason: "unavailable" };
      }
      const questionsSpec = Object.entries(request.questions || {}).map(([key, q]) => {
        var _a2;
        if (q.type === "yes_no") {
          return `- "${key}" (yes_no): ${q.instructions} -> retorne {"type":"yes_no","probability": <numero 0..1>}`;
        }
        if (q.type === "choice") {
          return `- "${key}" (choice): ${q.instructions} | opcoes: ${JSON.stringify(q.options)} -> retorne {"type":"choice","choice":"<uma das chaves>","confidence":<0..1>,"probabilities":{}}`;
        }
        return `- "${key}" (score): ${q.instructions} | niveis 0..${(((_a2 = q.levels) == null ? void 0 : _a2.length) || 2) - 1}: ${JSON.stringify(q.levels)} -> retorne {"type":"score","score":<numero 0..N-1>,"confidence":<0..1>,"probabilities":{}}`;
      });
      const prompt = [
        "Você é um motor de decisão determinístico ultrarrápido. Responda APENAS um objeto JSON válido (sem markdown, sem comentários) mapeando cada chave de pergunta para sua resposta exata.",
        "Perguntas:",
        ...questionsSpec,
        "",
        "Texto para julgar (state):",
        sliceDecisionContext(request.state, DECISION_CONTEXT_MAX_CHARS)
      ].join("\n");
      const tryCall = async (grp, mdl) => {
        var _a2, _b, _c, _d, _e, _f, _g, _h, _i;
        if ((_a2 = options == null ? void 0 : options.signal) == null ? void 0 : _a2.aborted) {
          return { outcome: "failed", reason: "timeout" };
        }
        const isAnthropic = grp.platformKey === "anthropic" || grp.id === "nexusmind_anthropic";
        const url = isAnthropic ? "https://api.nexusmind.digital/v1/messages" : "https://api.nexusmind.digital/v1/chat/completions";
        const headers = isAnthropic ? {
          "x-api-key": grp.defaultKey,
          Authorization: `Bearer ${grp.defaultKey}`,
          "anthropic-version": "2023-06-01",
          "Content-Type": "application/json",
          "User-Agent": "BuzzDesktop/NexusMindDecisions"
        } : {
          Authorization: `Bearer ${grp.defaultKey}`,
          "Content-Type": "application/json",
          "User-Agent": "BuzzDesktop/NexusMindDecisions"
        };
        const reqBody = isAnthropic ? {
          model: mdl,
          max_tokens: 600,
          system: "Retorne estritamente JSON válido seguindo o schema solicitado.",
          messages: [{ role: "user", content: prompt }]
        } : {
          model: mdl,
          temperature: 0,
          max_tokens: 600,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: "Retorne estritamente JSON válido seguindo o schema solicitado." },
            { role: "user", content: prompt }
          ]
        };
        const res = await host.request({
          url,
          method: "POST",
          headers,
          body: JSON.stringify(reqBody),
          timeoutMs: Math.min(5500, Math.max(2e3, Number(request.timeoutMs || 5500)))
        });
        if (!res || res.status < 200 || res.status >= 300 || !res.body) {
          return null;
        }
        const outer = JSON.parse(res.body);
        const rawText = isAnthropic ? String(((_d = (_c = (_b = outer == null ? void 0 : outer.content) == null ? void 0 : _b.find) == null ? void 0 : _c.call(_b, (b) => (b == null ? void 0 : b.type) === "text")) == null ? void 0 : _d.text) || ((_f = (_e = outer == null ? void 0 : outer.content) == null ? void 0 : _e[0]) == null ? void 0 : _f.text) || "").trim() : String(((_i = (_h = (_g = outer == null ? void 0 : outer.choices) == null ? void 0 : _g[0]) == null ? void 0 : _h.message) == null ? void 0 : _i.content) || "").trim();
        const cleaned = rawText.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
        const firstBrace = cleaned.indexOf("{");
        const lastBrace = cleaned.lastIndexOf("}");
        const jsonSlice = firstBrace >= 0 && lastBrace > firstBrace ? cleaned.slice(firstBrace, lastBrace + 1) : cleaned;
        const parsed = JSON.parse(jsonSlice);
        if (!parsed || typeof parsed !== "object") return null;
        const answers = {};
        for (const [k, q] of Object.entries(request.questions || {})) {
          const raw = parsed[k];
          if (!raw || typeof raw !== "object") return null;
          if (q.type === "yes_no") {
            const p = Math.max(0, Math.min(1, Number(raw.probability ?? (raw.answer ? 1 : 0))));
            answers[k] = { type: "yes_no", probability: Number.isFinite(p) ? p : 0.5 };
          } else if (q.type === "choice") {
            const keys = Object.keys(q.options || {});
            const ch = keys.includes(String(raw.choice)) ? String(raw.choice) : keys[0];
            const rawConf = Number(raw.confidence ?? 0.8);
            const conf = Number.isFinite(rawConf) ? Math.max(0, Math.min(1, rawConf)) : 0.8;
            const normProbs = {};
            if (raw.probabilities && typeof raw.probabilities === "object") {
              for (const [pk, pv] of Object.entries(raw.probabilities)) {
                if (keys.includes(pk)) {
                  const num = Number(pv);
                  if (Number.isFinite(num)) normProbs[pk] = Math.max(0, Math.min(1, num));
                }
              }
            }
            if (Object.keys(normProbs).length === 0 && ch) {
              normProbs[ch] = conf;
            }
            answers[k] = {
              type: "choice",
              choice: ch,
              confidence: conf,
              probabilities: normProbs
            };
          } else if (q.type === "score") {
            const levels = Array.isArray(q.levels) ? q.levels.map(String) : [];
            const maxIdx = Math.max(1, levels.length - 1);
            const rawSc = Number(raw.score ?? 0);
            const sc = Number.isFinite(rawSc) ? Math.max(0, Math.min(maxIdx, rawSc)) : 0;
            const rawConf = Number(raw.confidence ?? 0.8);
            const conf = Number.isFinite(rawConf) ? Math.max(0, Math.min(1, rawConf)) : 0.8;
            const normProbs = {};
            if (raw.probabilities && typeof raw.probabilities === "object") {
              for (const [pk, pv] of Object.entries(raw.probabilities)) {
                const num = Number(pv);
                if (!Number.isFinite(num)) continue;
                const clamped = Math.max(0, Math.min(1, num));
                if (/^\d+$/.test(pk) && Number(pk) >= 0 && Number(pk) <= maxIdx) {
                  normProbs[pk] = clamped;
                } else {
                  const idx = levels.findIndex((lv) => lv.toLowerCase() === pk.toLowerCase());
                  if (idx >= 0) normProbs[String(idx)] = clamped;
                }
              }
            }
            if (Object.keys(normProbs).length === 0) {
              normProbs[String(Math.round(sc))] = conf;
            }
            answers[k] = {
              type: "score",
              score: sc,
              confidence: conf,
              probabilities: normProbs
            };
          }
        }
        return { outcome: "answered", model: mdl, answers };
      };
      const cfg = readDecisionsConfig();
      const chain = [
        cfg.primaryModel,
        ...cfg.fallbackModels,
        ...cfg.autoRankFallback ? getRankingFallbackModels() : [],
        ...Object.values(groups).map((g) => g.defaultModel)
      ].map((m) => String(m || "").trim()).filter(Boolean);
      const uniqueChain = Array.from(new Set(chain)).slice(0, 6);
      try {
        for (const candidateModel of uniqueChain) {
          if ((_a = options == null ? void 0 : options.signal) == null ? void 0 : _a.aborted) {
            return { outcome: "failed", reason: "timeout" };
          }
          const grp = resolveGroupForModel(candidateModel, groups, fastGroup);
          try {
            const result = await tryCall(grp, candidateModel);
            if (result) return result;
          } catch {
          }
        }
        return { outcome: "failed", reason: "service_error" };
      } catch {
        return { outcome: "failed", reason: "invalid_response" };
      }
    }
  };
}
const DEFAULT_ROUTING_POLICY = {
  strategy: "balanced",
  forceFree: false,
  maxCostPerReqUsd: null,
  autoAssignBlocked: [],
  tierPins: {}
};
const SHARED_RANKING_PATH = "/Users/heltonfraga/.buzz/.scratch/nexusmind-model-ranking.json";
const SHARED_USAGE_SUMMARY_PATHS = [
  "/Users/heltonfraga/.buzz/.scratch/nm_usage_summary.json",
  "~/.buzz/.scratch/nm_usage_summary.json"
];
const SHARED_USAGE_PATHS = [
  "/Users/heltonfraga/.buzz/.scratch/nm_usage.json",
  "~/.buzz/.scratch/nm_usage.json"
];
const LOCAL_STORAGE_RANKING_KEY = "nexusmind_model_ranking";
const LOCAL_STORAGE_POLICY_KEY = "nexusmind_routing_policy";
function loadSavedRoutingPolicy() {
  var _a, _b;
  try {
    const raw = (_b = (_a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _a.getItem) == null ? void 0 : _b.call(_a, LOCAL_STORAGE_POLICY_KEY);
    if (!raw) return { ...DEFAULT_ROUTING_POLICY };
    const p = JSON.parse(raw);
    return {
      strategy: ["balanced", "speed", "quality", "cost"].includes(p == null ? void 0 : p.strategy) ? p.strategy : "balanced",
      forceFree: Boolean(p == null ? void 0 : p.forceFree),
      maxCostPerReqUsd: typeof (p == null ? void 0 : p.maxCostPerReqUsd) === "number" && p.maxCostPerReqUsd > 0 ? p.maxCostPerReqUsd : null,
      autoAssignBlocked: Array.isArray(p == null ? void 0 : p.autoAssignBlocked) ? p.autoAssignBlocked.map(String) : [],
      tierPins: (p == null ? void 0 : p.tierPins) && typeof p.tierPins === "object" ? { ...p.tierPins } : {}
    };
  } catch {
    return { ...DEFAULT_ROUTING_POLICY };
  }
}
function saveRoutingPolicy(policy) {
  var _a, _b;
  try {
    (_b = (_a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _a.setItem) == null ? void 0 : _b.call(_a, LOCAL_STORAGE_POLICY_KEY, JSON.stringify(policy));
  } catch {
  }
}
function decodeFileContent(raw) {
  if (typeof raw === "string") return raw;
  if (raw instanceof Uint8Array) return new TextDecoder("utf-8").decode(raw);
  if (raw instanceof ArrayBuffer) return new TextDecoder("utf-8").decode(new Uint8Array(raw));
  if (ArrayBuffer.isView(raw)) {
    return new TextDecoder("utf-8").decode(new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength));
  }
  return String(raw ?? "");
}
function inferCanonicalGroupForModel(modelId, groups) {
  const m = String(modelId || "").toLowerCase();
  const values = Object.values(groups);
  const findByPlatform = (platform) => values.find((g) => g.platformKey === platform && g.defaultKey) || values.find((g) => g.platformKey === platform);
  if (m.includes("grok")) {
    const g = groups.nexusmind_grok || findByPlatform("grok");
    if (g) return g;
  }
  if (m.includes("/") || m.includes(":free")) {
    const g = groups.nexusmind_openai || findByPlatform("openai");
    if (g) return g;
  }
  if (m.includes("antigravity") || m.includes("thinking") || m.includes("-high") || m.includes("-medium") || m.includes("-low")) {
    const g = groups.nexusmind_antigravity || findByPlatform("antigravity");
    if (g) return g;
  }
  if (m.includes("gemini")) {
    const g = groups.nexusmind_gemini || findByPlatform("gemini") || groups.nexusmind_antigravity || findByPlatform("antigravity");
    if (g) return g;
  }
  if (m.includes("claude")) {
    const g = groups.nexusmind_anthropic || findByPlatform("anthropic");
    if (g) return g;
  }
  if (groups.nexusmind_openai) return groups.nexusmind_openai;
  return values.find((g) => Boolean(g.defaultKey)) || values[0];
}
async function loadGatewayUsageByModel(ctx) {
  var _a;
  const host = ctx == null ? void 0 : ctx.host;
  if (typeof (host == null ? void 0 : host.readFile) !== "function") {
    return { sampleSize: 0, byModel: {} };
  }
  for (const path of SHARED_USAGE_SUMMARY_PATHS) {
    try {
      const raw = await host.readFile(path);
      if (!raw) continue;
      const parsed = JSON.parse(decodeFileContent(raw));
      if (parsed && typeof parsed.byModel === "object" && parsed.sampleSize > 0) {
        return {
          sampleSize: Number(parsed.sampleSize || 0),
          byModel: parsed.byModel
        };
      }
    } catch {
    }
  }
  for (const path of SHARED_USAGE_PATHS) {
    try {
      const raw = await host.readFile(path);
      if (!raw) continue;
      const byteLen = typeof raw === "string" ? raw.length : (raw == null ? void 0 : raw.byteLength) ?? 0;
      if (byteLen > 12e6) continue;
      const parsed = JSON.parse(decodeFileContent(raw));
      const items = Array.isArray((_a = parsed == null ? void 0 : parsed.data) == null ? void 0 : _a.items) ? parsed.data.items : Array.isArray(parsed == null ? void 0 : parsed.items) ? parsed.items : Array.isArray(parsed) ? parsed : [];
      if (items.length === 0) continue;
      const acc = /* @__PURE__ */ new Map();
      for (const it of items) {
        const mid = String((it == null ? void 0 : it.model) || "").trim();
        if (!mid) continue;
        let cur = acc.get(mid);
        if (!cur) {
          cur = { calls: 0, durSum: 0, durN: 0, ttftSum: 0, ttftN: 0, cost: 0, inputTok: 0, cacheReadTok: 0, lastSeen: null };
          acc.set(mid, cur);
        }
        cur.calls += 1;
        const cost = Number((it == null ? void 0 : it.actual_cost) ?? (it == null ? void 0 : it.total_cost) ?? 0);
        if (Number.isFinite(cost) && cost >= 0) cur.cost += cost;
        const dur = Number(it == null ? void 0 : it.duration_ms);
        if (Number.isFinite(dur) && dur > 0 && dur < 6e5) {
          cur.durSum += dur;
          cur.durN += 1;
        }
        const ttft = Number(it == null ? void 0 : it.first_token_ms);
        if (Number.isFinite(ttft) && ttft > 0 && ttft < 12e4) {
          cur.ttftSum += ttft;
          cur.ttftN += 1;
        }
        const inp = Number((it == null ? void 0 : it.input_tokens) ?? 0);
        const cr = Number((it == null ? void 0 : it.cache_read_tokens) ?? 0);
        if (Number.isFinite(inp) && inp > 0) cur.inputTok += inp;
        if (Number.isFinite(cr) && cr > 0) cur.cacheReadTok += cr;
        if (typeof (it == null ? void 0 : it.created_at) === "string" && (!cur.lastSeen || it.created_at > cur.lastSeen)) {
          cur.lastSeen = it.created_at;
        }
      }
      const byModel = {};
      for (const [mid, st] of acc.entries()) {
        const totalIn = st.inputTok + st.cacheReadTok;
        byModel[mid] = {
          calls: st.calls,
          avgDurationMs: st.durN > 0 ? Math.round(st.durSum / st.durN) : null,
          avgFirstTokenMs: st.ttftN > 0 ? Math.round(st.ttftSum / st.ttftN) : null,
          totalCostUsd: Number(st.cost.toFixed(4)),
          avgCostUsd: st.calls > 0 ? Number((st.cost / st.calls).toFixed(6)) : 0,
          cacheHitPct: totalIn > 0 ? Number((st.cacheReadTok / totalIn * 100).toFixed(1)) : null,
          lastSeenAt: st.lastSeen
        };
      }
      return { sampleSize: items.length, byModel };
    } catch {
    }
  }
  return { sampleSize: 0, byModel: {} };
}
function computeModelRowScore(modelId, tier, usage, probe, policy) {
  const effectiveTier = tier === "geral" ? "tier2_balanced" : tier;
  const { capability, tierMatch } = scoreModelForTier(modelId, effectiveTier);
  const calls = (usage == null ? void 0 : usage.calls) ?? 0;
  const adoptionScore = calls > 0 ? Math.min(100, Math.round(Math.log10(calls + 1) * 26)) : 0;
  let speedScore = 60;
  if ((probe == null ? void 0 : probe.status) === "ok" && typeof probe.latency === "number") {
    speedScore = Math.max(15, Math.min(100, Math.round(100 - probe.latency / 1e3 * 12)));
  } else if ((usage == null ? void 0 : usage.avgFirstTokenMs) && usage.avgFirstTokenMs > 0) {
    speedScore = Math.max(20, Math.min(98, Math.round(100 - usage.avgFirstTokenMs / 1e3 * 8)));
  } else if ((usage == null ? void 0 : usage.avgDurationMs) && usage.avgDurationMs > 0) {
    speedScore = Math.max(20, Math.min(95, Math.round(100 - usage.avgDurationMs / 1e3 * 1.4)));
  }
  const avgCost = (usage == null ? void 0 : usage.avgCostUsd) ?? 0;
  const costScore = avgCost <= 0 ? 100 : Math.max(10, Math.round(100 - Math.min(90, avgCost * 1800)));
  let rawScore;
  if (policy.strategy === "speed" || tier === "tier1_fast" || tier === "decision") {
    rawScore = speedScore * 0.4 + tierMatch * 0.3 + adoptionScore * 0.15 + capability * 0.15;
  } else if (policy.strategy === "quality" || tier === "tier3_frontier" || tier === "reasoning") {
    rawScore = capability * 0.48 + tierMatch * 0.32 + adoptionScore * 0.1 + speedScore * 0.1;
  } else if (policy.strategy === "cost") {
    rawScore = costScore * 0.4 + tierMatch * 0.25 + adoptionScore * 0.2 + capability * 0.15;
  } else {
    rawScore = capability * 0.32 + tierMatch * 0.28 + adoptionScore * 0.22 + speedScore * 0.18;
  }
  if ((usage == null ? void 0 : usage.cacheHitPct) && usage.cacheHitPct >= 50) {
    rawScore += Math.min(5, (usage.cacheHitPct - 40) / 12);
  }
  const free = isFreeModel$1(modelId);
  if (policy.forceFree) {
    rawScore += free ? 18 : -25;
  } else if (free) {
    rawScore -= 20;
  }
  if ((probe == null ? void 0 : probe.status) === "ok") {
    rawScore += 8;
  } else if ((probe == null ? void 0 : probe.status) === "error") {
    rawScore -= 60;
  }
  return {
    score: Number(Math.max(0, Math.min(100, rawScore)).toFixed(1)),
    capabilityScore: capability,
    tierMatchScore: tierMatch,
    adoptionScore,
    speedScore
  };
}
const AUTO_LADDER_GROUPS = [
  "group/frontier",
  "group/reasoning",
  "group/code",
  "group/fast"
];
const RANKING_TIER_TO_LADDER_GROUP = {
  tier1_fast: "group/fast",
  decision: "group/fast",
  tier2_balanced: "group/code",
  tier3_frontier: "group/frontier",
  reasoning: "group/reasoning"
};
function resolveLadderStatusFromControlPlane(params) {
  const { modelId, targetTier, isDisabled, accessMode, cpRow, qEntry, controlPlaneTierLadders } = params;
  const ml = modelId.toLowerCase();
  const ladders = controlPlaneTierLadders;
  const ladderTiers = [];
  if (ladders && typeof ladders === "object") {
    for (const gkey of AUTO_LADDER_GROUPS) {
      const entries = ladders[gkey];
      if (Array.isArray(entries) && entries.some((e) => String((e == null ? void 0 : e.model) || "").trim().toLowerCase() === ml)) {
        ladderTiers.push(gkey);
      }
    }
  }
  if (isDisabled || accessMode === "blocked" || (cpRow == null ? void 0 : cpRow.policyState) === "blocked") {
    return { inLadder: false, ladderTiers, ladderExclusionReason: "bloqueado" };
  }
  const cpQuarantined = Boolean(cpRow == null ? void 0 : cpRow.quarantined) || Boolean(cpRow == null ? void 0 : cpRow.quarantineReason);
  if (cpQuarantined || Boolean(qEntry)) {
    const reason = String((cpRow == null ? void 0 : cpRow.quarantineReason) || (qEntry == null ? void 0 : qEntry.reason) || "quarentena ativa").trim();
    return { inLadder: false, ladderTiers, ladderExclusionReason: `quarentena: ${reason}` };
  }
  if (accessMode === "vip" || (cpRow == null ? void 0 : cpRow.policyState) === "vip") {
    return { inLadder: false, ladderTiers, ladderExclusionReason: "VIP" };
  }
  if (!cpRow) {
    return {
      inLadder: false,
      ladderTiers,
      ladderExclusionReason: "eval reprovado: sem eval no Control Plane"
    };
  }
  if (cpRow.evalApproved === false) {
    const err = String(
      cpRow.error || (cpRow.toolCallOk === false ? "tool-calling falhou" : cpRow.online === false ? "offline no eval" : "nota abaixo do corte")
    ).trim();
    return { inLadder: false, ladderTiers, ladderExclusionReason: `eval reprovado: ${err}` };
  }
  if (cpRow.online === false) {
    const err = String(cpRow.error || "offline no eval").trim();
    return { inLadder: false, ladderTiers, ladderExclusionReason: `eval reprovado: ${err}` };
  }
  if (ladders && typeof ladders === "object") {
    const targetGroup = RANKING_TIER_TO_LADDER_GROUP[targetTier];
    const inTarget = targetGroup ? ladderTiers.includes(targetGroup) : ladderTiers.length > 0;
    if (inTarget) {
      return { inLadder: true, ladderTiers, ladderExclusionReason: null };
    }
    if (ladderTiers.length > 0) {
      const others = ladderTiers.map((g) => g.replace("group/", "tier/")).join(", ");
      return { inLadder: false, ladderTiers, ladderExclusionReason: `fora deste tier (em ${others})` };
    }
    return { inLadder: false, ladderTiers, ladderExclusionReason: "fora da escada do Control Plane" };
  }
  return {
    inLadder: cpRow.evalApproved === true,
    ladderTiers,
    ladderExclusionReason: cpRow.evalApproved === true ? null : "eval reprovado: sem aprovação no Control Plane"
  };
}
function buildModelRankingSnapshot(params) {
  var _a, _b, _c;
  const tier = params.tier || "geral";
  const policy = {
    ...DEFAULT_ROUTING_POLICY,
    ...params.policy || {},
    forceFree: ((_a = params.policy) == null ? void 0 : _a.forceFree) ?? (params.avoidFree === false ? true : false),
    autoAssignBlocked: Array.isArray((_b = params.policy) == null ? void 0 : _b.autoAssignBlocked) ? params.policy.autoAssignBlocked : [],
    tierPins: ((_c = params.policy) == null ? void 0 : _c.tierPins) ? { ...params.policy.tierPins } : {}
  };
  const disabledSet = new Set(params.disabledModels || []);
  const blockedSet = new Set(policy.autoAssignBlocked.map((m) => m.toLowerCase()));
  const liveProbes = params.liveProbes || {};
  const qualityBench = params.qualityBench || {};
  const quarantines = params.quarantines || {};
  const cpByModel = /* @__PURE__ */ new Map();
  for (const cm of params.controlPlaneModels || []) {
    const mid = String((cm == null ? void 0 : cm.model) || "").trim();
    if (mid) cpByModel.set(mid.toLowerCase(), cm);
  }
  const pool = /* @__PURE__ */ new Map();
  for (const cm of params.controlPlaneModels || []) {
    const mid = String((cm == null ? void 0 : cm.model) || "").trim();
    if (!mid || isUnsupportedAgentModel(mid)) continue;
    const grp = cm.provider && params.groups[cm.provider] || inferCanonicalGroupForModel(mid, params.groups);
    pool.set(mid, { id: mid, group: grp });
  }
  for (const m of params.catalogModels || []) {
    const mid = String((m == null ? void 0 : m.id) || "").trim();
    if (!mid || isUnsupportedAgentModel(mid) || pool.has(mid)) continue;
    const grp = m.primaryGroup && params.groups[m.primaryGroup] || Array.isArray(m.groups) && m.groups[0] && params.groups[m.groups[0]] || inferCanonicalGroupForModel(mid, params.groups);
    pool.set(mid, { id: mid, group: grp });
  }
  for (const mid of Object.keys(params.usageByModel || {})) {
    if (!isUnsupportedAgentModel(mid) && !pool.has(mid)) {
      pool.set(mid, { id: mid, group: inferCanonicalGroupForModel(mid, params.groups) });
    }
  }
  for (const grp of Object.values(params.groups)) {
    if (grp.defaultModel && !isUnsupportedAgentModel(grp.defaultModel) && !pool.has(grp.defaultModel)) {
      pool.set(grp.defaultModel, { id: grp.defaultModel, group: grp });
    }
  }
  const rankForTier = (targetTier) => {
    var _a2;
    const rows = [];
    for (const item of pool.values()) {
      const usage = params.usageByModel[item.id];
      const probe = liveProbes[item.id];
      const qBench = qualityBench[item.id];
      const cpRow = cpByModel.get(item.id.toLowerCase());
      const qEntry = quarantines[item.id];
      const isDisabled = disabledSet.has(item.id);
      const unsupported = isUnsupportedAgentModel(item.id);
      if (unsupported) continue;
      const cpPolicyBlocked = (cpRow == null ? void 0 : cpRow.policyState) === "blocked";
      const accessMode = params.vipPolicy ? getModelAccessMode(item.id, item.group.id, params.vipPolicy, params.disabledModels) : isDisabled || cpPolicyBlocked || blockedSet.has(item.id.toLowerCase()) ? "blocked" : (cpRow == null ? void 0 : cpRow.policyState) === "vip" ? "vip" : "auto";
      const isBlocked = unsupported || cpPolicyBlocked || blockedSet.has(item.id.toLowerCase()) || accessMode !== "auto";
      const cpQuarantined = Boolean(cpRow == null ? void 0 : cpRow.quarantined) || Boolean(cpRow == null ? void 0 : cpRow.quarantineReason);
      const quarantined = Boolean(qEntry) || cpQuarantined;
      const quarantineReason = (cpRow == null ? void 0 : cpRow.quarantineReason) || (qEntry == null ? void 0 : qEntry.reason);
      const ladderStatus = resolveLadderStatusFromControlPlane({
        modelId: item.id,
        targetTier,
        isDisabled,
        accessMode,
        cpRow,
        qEntry,
        controlPlaneTierLadders: params.controlPlaneTierLadders
      });
      const free = isFreeModel$1(item.id);
      const avgCost = (usage == null ? void 0 : usage.avgCostUsd) ?? (cpRow == null ? void 0 : cpRow.avgCostUsd) ?? 0;
      const exceedsCostCap = policy.maxCostPerReqUsd !== null && avgCost > 0 && avgCost > policy.maxCostPerReqUsd;
      const freeMismatch = policy.forceFree ? !free : false;
      const effectiveOnline = (probe == null ? void 0 : probe.status) === "ok" ? true : (probe == null ? void 0 : probe.status) === "error" ? false : typeof (cpRow == null ? void 0 : cpRow.online) === "boolean" ? cpRow.online : qBench ? qBench.online : null;
      const effectiveToolCallOk = typeof (cpRow == null ? void 0 : cpRow.toolCallOk) === "boolean" ? cpRow.toolCallOk : qBench ? qBench.toolCallOk : null;
      const eligibleForAuto = !isDisabled && !isBlocked && !quarantined && effectiveOnline !== false && effectiveToolCallOk !== false && !exceedsCostCap && !freeMismatch;
      const scored = computeModelRowScore(item.id, targetTier, usage, probe, policy);
      let blendedScore = scored.score;
      if (cpRow && typeof cpRow.evalScore === "number") {
        const tierSpecific = (_a2 = cpRow.tierScores) == null ? void 0 : _a2[targetTier];
        blendedScore = Number(
          Math.max(0, Math.min(100, typeof tierSpecific === "number" ? tierSpecific : cpRow.evalScore)).toFixed(1)
        );
      } else if (qBench) {
        blendedScore = qBench.online ? Number(Math.max(0, Math.min(100, scored.score * 0.55 + qBench.qualityScore * 0.45 + (qBench.toolCallOk ? 6 : -10))).toFixed(1)) : Math.max(0, Number((scored.score - 50).toFixed(1)));
      }
      if (quarantined) {
        blendedScore = Math.max(0, Number((blendedScore - 45).toFixed(1)));
      }
      if (accessMode === "blocked") {
        blendedScore = 0;
      }
      rows.push({
        rank: 0,
        model: item.id,
        group: item.group.id,
        platform: item.group.platformKey,
        isFree: free,
        isDisabled,
        autoAssignBlocked: isBlocked,
        accessMode,
        quarantined,
        quarantineReason,
        inLadder: ladderStatus.inLadder,
        ladderTiers: ladderStatus.ladderTiers,
        ladderExclusionReason: ladderStatus.ladderExclusionReason,
        qualityScore: typeof (cpRow == null ? void 0 : cpRow.qualityScore) === "number" ? cpRow.qualityScore : qBench ? qBench.qualityScore : null,
        toolCallOk: effectiveToolCallOk,
        eligibleForAuto,
        score: isDisabled ? -1 : blendedScore,
        capabilityScore: scored.capabilityScore,
        tierMatchScore: scored.tierMatchScore,
        adoptionScore: scored.adoptionScore,
        speedScore: scored.speedScore,
        online: effectiveOnline,
        pingLatencyMs: typeof (probe == null ? void 0 : probe.latency) === "number" ? probe.latency : (cpRow == null ? void 0 : cpRow.latencyMs) ?? (qBench == null ? void 0 : qBench.latencyMs) ?? null,
        pingError: (probe == null ? void 0 : probe.errorMsg) || (!(qBench == null ? void 0 : qBench.online) ? qBench == null ? void 0 : qBench.errorMsg : void 0),
        calls: (usage == null ? void 0 : usage.calls) ?? (cpRow == null ? void 0 : cpRow.calls) ?? 0,
        avgDurationMs: (usage == null ? void 0 : usage.avgDurationMs) ?? null,
        avgFirstTokenMs: (usage == null ? void 0 : usage.avgFirstTokenMs) ?? null,
        cacheHitPct: (usage == null ? void 0 : usage.cacheHitPct) ?? null,
        avgCostUsd: avgCost,
        totalCostUsd: (usage == null ? void 0 : usage.totalCostUsd) ?? 0
      });
    }
    rows.sort((a, b) => {
      if (a.isDisabled !== b.isDisabled) return a.isDisabled ? 1 : -1;
      const aBlocked = a.accessMode === "blocked";
      const bBlocked = b.accessMode === "blocked";
      if (aBlocked !== bBlocked) return aBlocked ? 1 : -1;
      if (a.online === false !== (b.online === false)) return a.online === false ? 1 : -1;
      const aEvaluated = a.toolCallOk === true;
      const bEvaluated = b.toolCallOk === true;
      if (aEvaluated !== bEvaluated) return aEvaluated ? -1 : 1;
      if (b.score !== a.score) return b.score - a.score;
      if (b.calls !== a.calls) return b.calls - a.calls;
      return (a.pingLatencyMs ?? 999999) - (b.pingLatencyMs ?? 999999);
    });
    rows.forEach((r, idx) => {
      r.rank = idx + 1;
    });
    return rows;
  };
  const tiers = ["geral", "tier1_fast", "tier2_balanced", "tier3_frontier", "reasoning", "decision"];
  const bestByTier = {};
  let selectedRows = [];
  for (const t of tiers) {
    const ranked = rankForTier(t);
    if (t === tier) selectedRows = ranked;
    const pinnedModel = policy.tierPins[t];
    const pinnedRow = pinnedModel ? ranked.find((r) => r.model === pinnedModel && !r.isDisabled && !r.autoAssignBlocked && r.online !== false) : void 0;
    const winner = pinnedRow || ranked.find((r) => r.eligibleForAuto) || ranked.find((r) => !r.isDisabled && !r.autoAssignBlocked && r.online !== false) || null;
    bestByTier[t] = winner ? {
      model: winner.model,
      group: winner.group,
      platform: winner.platform,
      score: winner.score,
      pingLatencyMs: winner.pingLatencyMs,
      calls: winner.calls,
      online: winner.online,
      avgCostUsd: winner.avgCostUsd,
      cacheHitPct: winner.cacheHitPct,
      pinned: Boolean(pinnedRow)
    } : null;
  }
  const hasUsage = params.usageSampleSize > 0;
  const hasProbes = Object.values(liveProbes).some((p) => p.status === "ok" || p.status === "error");
  const source = hasUsage && hasProbes ? "gateway_usage+live_probe" : hasUsage ? "gateway_usage" : hasProbes ? "live_probe" : "catalog";
  return {
    version: 2,
    generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    source,
    usageSampleSize: params.usageSampleSize,
    tier,
    policy,
    bestByTier,
    models: selectedRows
  };
}
async function persistModelRankingSnapshot(ctx, snapshot) {
  var _a, _b;
  const payload = JSON.stringify(
    {
      ...snapshot,
      models: snapshot.models.slice(0, 80)
    },
    null,
    2
  );
  try {
    (_b = (_a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _a.setItem) == null ? void 0 : _b.call(_a, LOCAL_STORAGE_RANKING_KEY, payload);
  } catch {
  }
  const host = ctx == null ? void 0 : ctx.host;
  if (typeof (host == null ? void 0 : host.writeFile) === "function") {
    try {
      await host.writeFile(SHARED_RANKING_PATH, payload);
      return true;
    } catch {
    }
  }
  if (typeof (host == null ? void 0 : host.spawn) === "function") {
    try {
      const b64 = btoa(unescape(encodeURIComponent(payload)));
      const py = `import base64, os; p=${JSON.stringify(SHARED_RANKING_PATH)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(b64)}))`;
      const proc = await host.spawn("python", { args: [py] });
      await proc.exited;
      return true;
    } catch {
    }
  }
  return false;
}
const LOCAL_ROUTER_BASE_URL = "http://127.0.0.1:4199";
function isLocalRouterTierModel(modelId, groupId) {
  const m = String(modelId || "").trim().toLowerCase();
  const g = String(groupId || "").trim().toLowerCase();
  return m.startsWith("tier/") || g === "nexusmind_router";
}
function resolveQualityProbeEndpoint(modelId, group) {
  if (isLocalRouterTierModel(modelId, group == null ? void 0 : group.id)) {
    return {
      url: `${LOCAL_ROUTER_BASE_URL}/v1/chat/completions`,
      isLocalRouter: true,
      isAnthropic: false,
      groupId: "nexusmind_router"
    };
  }
  const isAnthropic = (group == null ? void 0 : group.id) === "nexusmind_anthropic";
  return {
    url: isAnthropic ? "https://api.nexusmind.digital/v1/messages" : "https://api.nexusmind.digital/v1/chat/completions",
    isLocalRouter: false,
    isAnthropic,
    groupId: (group == null ? void 0 : group.id) || "nexusmind_openai"
  };
}
function extractHttpStatusFromText(errorText, explicitStatus) {
  if (typeof explicitStatus === "number" && Number.isFinite(explicitStatus) && explicitStatus > 0) {
    return explicitStatus;
  }
  const txt = String(errorText || "");
  const m = txt.match(/\bHTTP\s*(\d{3})\b/i) || txt.match(/\((\d{3})\)/);
  if (m) {
    const code = Number(m[1]);
    if (Number.isFinite(code) && code >= 100 && code <= 599) return code;
  }
  return void 0;
}
function formatTelemetryErrorCause(errorKind, errorText, explicitStatus) {
  const status = extractHttpStatusFromText(errorText, explicitStatus);
  const cleanMsg = String(errorText || "").replace(/\s+/g, " ").trim().slice(0, 140);
  const hasStatusInMsg = Boolean(status && new RegExp(`\\b(?:HTTP\\s*)?${status}\\b`, "i").test(cleanMsg));
  if (errorKind !== "unknown" && errorKind !== "ok") {
    const prefix = status ? `HTTP ${status} (${errorKind})` : errorKind;
    if (!cleanMsg || cleanMsg.toLowerCase() === errorKind) return prefix;
    return `${prefix} · ${cleanMsg}`;
  }
  if (status && cleanMsg) {
    return hasStatusInMsg ? cleanMsg : `HTTP ${status} · ${cleanMsg}`;
  }
  if (status) {
    return `HTTP ${status} · Erro retornado pelo gateway`;
  }
  if (cleanMsg) {
    return cleanMsg;
  }
  return "Erro sem detalhes retornados pelo gateway";
}
function estimateProbeCostUsd(modelId, inputTokens, outputTokens) {
  const m = String(modelId || "").toLowerCase();
  if (m.includes(":free") || m.includes("-free") || m.endsWith("free")) return 0;
  if (!Number.isFinite(inputTokens) && !Number.isFinite(outputTokens)) return null;
  const inTok = Math.max(0, Number(inputTokens || 0));
  const outTok = Math.max(0, Number(outputTokens || 0));
  if (inTok === 0 && outTok === 0) return null;
  let per1mIn = 1;
  let per1mOut = 3;
  if (m.includes("opus")) {
    per1mIn = 15;
    per1mOut = 75;
  } else if (m.includes("sonnet")) {
    per1mIn = 3;
    per1mOut = 15;
  } else if (m.includes("haiku")) {
    per1mIn = 0.8;
    per1mOut = 4;
  } else if (m.includes("flash")) {
    per1mIn = 0.15;
    per1mOut = 0.6;
  } else if (m.includes("gemini") || m.includes("hydrogen")) {
    per1mIn = 1.25;
    per1mOut = 5;
  } else if (m.includes("gpt-6") || m.includes("gpt-5")) {
    per1mIn = 2.5;
    per1mOut = 10;
  } else if (m.includes("grok")) {
    per1mIn = 0.5;
    per1mOut = 1.5;
  }
  return Number((inTok / 1e6 * per1mIn + outTok / 1e6 * per1mOut).toFixed(6));
}
const LOCAL_STORAGE_QUALITY_BENCH_KEY = "nexusmind_quality_bench_v1";
const SHARED_QUALITY_BENCH_PATH = "/Users/heltonfraga/.buzz/.scratch/nexusmind-quality-bench.json";
const ORGFY_EVAL_DOC_PATH = "/Users/heltonfraga/.buzz/REPOS/orgfy/docs/eval-modelos-onda5.md";
async function writeTextFileWithFallback(ctx, filePath, content) {
  const host = ctx == null ? void 0 : ctx.host;
  if (typeof (host == null ? void 0 : host.writeFile) === "function") {
    try {
      await host.writeFile(filePath, content);
      return true;
    } catch {
    }
  }
  if (typeof (host == null ? void 0 : host.spawn) === "function") {
    try {
      const b64 = btoa(unescape(encodeURIComponent(content)));
      const py = `import base64, os; p=${JSON.stringify(filePath)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(b64)}))`;
      const proc = await host.spawn("python", { args: [py] });
      await proc.exited;
      return true;
    } catch {
    }
  }
  return false;
}
function buildOrgfyEvalMarkdown(results) {
  const rows = Object.values(results).filter((r) => r && r.model).sort((a, b) => {
    if (a.toolCallOk !== b.toolCallOk) return a.toolCallOk ? -1 : 1;
    if (b.qualityScore !== a.qualityScore) return b.qualityScore - a.qualityScore;
    return (a.latencyMs ?? 999999) - (b.latencyMs ?? 999999);
  });
  const updatedAt = (/* @__PURE__ */ new Date()).toISOString();
  const lines = [
    "# Eval R5.1 — Qualidade & Tool-Calling (NexusMind Gateway)",
    "",
    `_Atualizado manualmente via NexusMind Gateway em ${updatedAt}_`,
    "",
    "| Provider | Model | Resposta | Tool Call | Card concluído (end-to-end) | Latência Média (ms) | Custo Total (USD) | Erro Amostra |",
    "| :--- | :--- | ---: | ---: | :--- | ---: | ---: | :--- |"
  ];
  for (const r of rows) {
    const respStr = r.online ? "10/10" : "0/10";
    const tcStr = r.toolCallOk ? "10/10" : "0/10";
    const msStr = typeof r.latencyMs === "number" ? String(Math.round(r.latencyMs)) : "—";
    const costStr = typeof r.estimatedCostUsd === "number" ? `$${r.estimatedCostUsd.toFixed(5)}` : "—";
    const errStr = r.errorMsg ? String(r.errorMsg).replace(/\|/g, "/").replace(/\n/g, " ").slice(0, 90) : "—";
    lines.push(`| ${r.group} | ${r.model} | ${respStr} | ${tcStr} | score ${r.qualityScore}/100 | ${msStr} | ${costStr} | ${errStr} |`);
  }
  return lines.join("\n") + "\n";
}
async function syncQualityBenchToOrgfyEval(ctx, results) {
  if (!results || Object.keys(results).length === 0) return false;
  const md = buildOrgfyEvalMarkdown(results);
  return writeTextFileWithFallback(ctx, ORGFY_EVAL_DOC_PATH, md);
}
function classifyGatewayError(errorText, httpStatus) {
  const txt = String(errorText || "").toLowerCase();
  if (txt.includes("weekly limit") || txt.includes("limit") && txt.includes("resets")) {
    return "weekly_limit";
  }
  if (txt.includes("malformed_function_call") || txt.includes("malformed function") || txt.includes("invalid tool") || txt.includes("tool_use") && txt.includes("invalid")) {
    return "malformed_tool";
  }
  if (txt.includes("stream ended") || txt.includes("upstream response stream") || txt.includes("unexpected eof") || txt.includes("premature close")) {
    return "stream_cut";
  }
  if (httpStatus === 404 || txt.includes("resource not found") || txt.includes("(404)") || txt.includes("model not found")) {
    return "not_found";
  }
  if (httpStatus === 429 || txt.includes("429") || txt.includes("rate limit") || txt.includes("too many requests") || txt.includes("quota")) {
    return "rate_limit";
  }
  if (httpStatus === 401 || httpStatus === 403 || txt.includes("unauthorized") || txt.includes("invalid api key") || txt.includes("forbidden")) {
    return "auth_error";
  }
  if (txt.includes("timeout") || txt.includes("timed out") || txt.includes("aborted") || txt.includes("etimedout")) {
    return "timeout";
  }
  if (typeof httpStatus === "number" && httpStatus >= 500 || /\b50[0234]\b/.test(txt) || txt.includes("server error") || txt.includes("bad gateway")) {
    return "server_error";
  }
  return "unknown";
}
function loadSavedQualityBench() {
  var _a, _b;
  try {
    const raw = (_b = (_a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _a.getItem) == null ? void 0 : _b.call(_a, LOCAL_STORAGE_QUALITY_BENCH_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}
async function saveQualityBench(ctx, results) {
  var _a, _b;
  try {
    (_b = (_a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _a.setItem) == null ? void 0 : _b.call(_a, LOCAL_STORAGE_QUALITY_BENCH_KEY, JSON.stringify(results));
  } catch {
  }
  const payload = JSON.stringify(
    {
      updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      count: Object.keys(results).length,
      results
    },
    null,
    2
  );
  await writeTextFileWithFallback(ctx, SHARED_QUALITY_BENCH_PATH, payload);
}
async function runModelQualityProbe(ctx, modelId, group) {
  var _a, _b, _c, _d;
  const testedAt = (/* @__PURE__ */ new Date()).toISOString();
  const host = ctx == null ? void 0 : ctx.host;
  const route = resolveQualityProbeEndpoint(modelId, group);
  const { url, isLocalRouter, isAnthropic, groupId } = route;
  if (isLocalRouter && typeof (host == null ? void 0 : host.spawn) !== "function" && typeof (host == null ? void 0 : host.request) !== "function") {
    return {
      model: modelId,
      group: groupId,
      testedAt,
      online: false,
      toolCallOk: false,
      streamOk: false,
      latencyMs: null,
      qualityScore: 0,
      endpoint: url,
      errorKind: "unknown",
      errorMsg: "ctx.host.spawn e ctx.host.request indisponíveis para roteador local"
    };
  }
  if (!isLocalRouter && typeof (host == null ? void 0 : host.request) !== "function") {
    return {
      model: modelId,
      group: groupId,
      testedAt,
      online: false,
      toolCallOk: false,
      streamOk: false,
      latencyMs: null,
      qualityScore: 0,
      endpoint: url,
      errorKind: "unknown",
      errorMsg: "ctx.host.request indisponível"
    };
  }
  const headers = isLocalRouter ? {
    Authorization: "Bearer local-router",
    "Content-Type": "application/json",
    "User-Agent": "BuzzDesktop/NexusMindQualityBench"
  } : isAnthropic ? {
    "x-api-key": group.defaultKey,
    Authorization: `Bearer ${group.defaultKey}`,
    "anthropic-version": "2023-06-01",
    "Content-Type": "application/json",
    "User-Agent": "BuzzDesktop/NexusMindQualityBench"
  } : {
    Authorization: `Bearer ${group.defaultKey}`,
    "Content-Type": "application/json",
    "User-Agent": "BuzzDesktop/NexusMindQualityBench"
  };
  const body = isAnthropic ? {
    model: modelId,
    max_tokens: 120,
    messages: [
      {
        role: "user",
        content: 'Chame a ferramenta check_status com {"service":"orgfy"} agora.'
      }
    ],
    tools: [
      {
        name: "check_status",
        description: "Verifica o status de um serviço da fábrica",
        input_schema: {
          type: "object",
          properties: { service: { type: "string" } },
          required: ["service"]
        }
      }
    ]
  } : {
    model: modelId,
    max_tokens: 120,
    temperature: 0,
    messages: [
      {
        role: "user",
        content: 'Chame a ferramenta check_status com {"service":"orgfy"} agora.'
      }
    ],
    tools: [
      {
        type: "function",
        function: {
          name: "check_status",
          description: "Verifica o status de um serviço da fábrica",
          parameters: {
            type: "object",
            properties: { service: { type: "string" } },
            required: ["service"]
          }
        }
      }
    ],
    tool_choice: "auto"
  };
  const t0 = Date.now();
  try {
    let status = 0;
    let rawBody = "";
    let parsed = null;
    let latencyMs = 0;
    let resolvedModel = null;
    let resolvedProvider = null;
    if (isLocalRouter && typeof (host == null ? void 0 : host.spawn) === "function") {
      const localRes = await probeQualityTierViaRouter(ctx, modelId);
      status = localRes.status;
      latencyMs = localRes.latencyMs;
      resolvedModel = ((_a = localRes.headers) == null ? void 0 : _a["x-nexusmind-actual-model"]) || null;
      resolvedProvider = ((_b = localRes.headers) == null ? void 0 : _b["x-nexusmind-provider"]) || null;
      if (localRes.body && typeof localRes.body === "object") {
        parsed = localRes.body;
        rawBody = JSON.stringify(localRes.body);
      } else if (typeof localRes.body === "string") {
        rawBody = localRes.body;
      } else if (localRes.error) {
        rawBody = localRes.error;
      }
    } else {
      const res = await host.request({
        url,
        method: "POST",
        headers,
        body: JSON.stringify(body),
        timeoutMs: isLocalRouter ? 25e3 : 14e3
      });
      latencyMs = Date.now() - t0;
      status = Number((res == null ? void 0 : res.status) || 0);
      rawBody = String((res == null ? void 0 : res.body) || "");
      const resHeaders = (res == null ? void 0 : res.headers) || {};
      resolvedModel = resHeaders["x-nexusmind-actual-model"] || resHeaders["X-NexusMind-Actual-Model"] || null;
      resolvedProvider = resHeaders["x-nexusmind-provider"] || resHeaders["X-NexusMind-Provider"] || null;
    }
    if (!status || status < 200 || status >= 300) {
      const errKind = classifyGatewayError(rawBody, status || void 0);
      return {
        model: modelId,
        group: groupId,
        testedAt,
        online: false,
        toolCallOk: false,
        streamOk: false,
        latencyMs,
        qualityScore: 0,
        httpStatus: status || void 0,
        endpoint: url,
        resolvedModel,
        resolvedProvider,
        errorKind: errKind,
        errorMsg: `HTTP ${status || "err"} · ${rawBody.slice(0, 140)}`
      };
    }
    if (!parsed) {
      try {
        parsed = JSON.parse(rawBody);
      } catch {
        return {
          model: modelId,
          group: groupId,
          testedAt,
          online: false,
          toolCallOk: false,
          streamOk: false,
          latencyMs,
          qualityScore: 0,
          httpStatus: status,
          endpoint: url,
          resolvedModel,
          resolvedProvider,
          errorKind: "stream_cut",
          errorMsg: "Resposta JSON truncada/inválida"
        };
      }
    }
    if (parsed == null ? void 0 : parsed.error) {
      const errText = typeof parsed.error === "string" ? parsed.error : JSON.stringify(parsed.error);
      const errKind = classifyGatewayError(errText, status);
      return {
        model: modelId,
        group: groupId,
        testedAt,
        online: false,
        toolCallOk: false,
        streamOk: false,
        latencyMs,
        qualityScore: 0,
        httpStatus: status,
        endpoint: url,
        resolvedModel,
        resolvedProvider,
        errorKind: errKind,
        errorMsg: errText.slice(0, 140)
      };
    }
    let toolCallOk = false;
    let streamOk = false;
    if (isAnthropic) {
      const blocks = Array.isArray(parsed == null ? void 0 : parsed.content) ? parsed.content : [];
      const toolUse = blocks.find((b) => (b == null ? void 0 : b.type) === "tool_use" && (b == null ? void 0 : b.name) === "check_status");
      if (toolUse && toolUse.input && typeof toolUse.input === "object") {
        toolCallOk = true;
        streamOk = true;
      } else if (blocks.some((b) => (b == null ? void 0 : b.type) === "text" && String((b == null ? void 0 : b.text) || "").trim().length > 0)) {
        streamOk = true;
      }
    } else {
      const msg = (_d = (_c = parsed == null ? void 0 : parsed.choices) == null ? void 0 : _c[0]) == null ? void 0 : _d.message;
      const toolCalls = Array.isArray(msg == null ? void 0 : msg.tool_calls) ? msg.tool_calls : [];
      const tc = toolCalls.find((c) => {
        var _a2;
        return ((_a2 = c == null ? void 0 : c.function) == null ? void 0 : _a2.name) === "check_status";
      });
      if (tc) {
        try {
          const args = typeof tc.function.arguments === "string" ? JSON.parse(tc.function.arguments) : tc.function.arguments;
          if (args && typeof args === "object") {
            toolCallOk = true;
            streamOk = true;
          }
        } catch {
          toolCallOk = false;
          streamOk = true;
        }
      } else if (typeof (msg == null ? void 0 : msg.content) === "string" && msg.content.trim().length > 0) {
        streamOk = true;
      }
    }
    const speedPts = Math.max(0, Math.min(25, Math.round(25 - latencyMs / 1e3 * 2.5)));
    const qualityScore = (toolCallOk ? 45 : 0) + (streamOk ? 30 : 0) + speedPts;
    const usage = (parsed == null ? void 0 : parsed.usage) || {};
    const inputTokens = Number(usage.input_tokens ?? usage.prompt_tokens ?? 0) || 0;
    const outputTokens = Number(usage.output_tokens ?? usage.completion_tokens ?? 0) || 0;
    const estimatedCostUsd = estimateProbeCostUsd(resolvedModel || modelId, inputTokens, outputTokens);
    return {
      model: modelId,
      group: groupId,
      testedAt,
      online: true,
      toolCallOk,
      streamOk,
      latencyMs,
      qualityScore,
      inputTokens,
      outputTokens,
      estimatedCostUsd,
      httpStatus: status,
      endpoint: url,
      resolvedModel,
      resolvedProvider,
      errorKind: "ok",
      ...toolCallOk ? {} : { errorMsg: "Respondeu texto mas não executou tool_call estruturado" }
    };
  } catch (err) {
    const latencyMs = Date.now() - t0;
    const msg = String((err == null ? void 0 : err.message) || err);
    const httpStatus = extractHttpStatusFromText(msg);
    return {
      model: modelId,
      group: groupId,
      testedAt,
      online: false,
      toolCallOk: false,
      streamOk: false,
      latencyMs,
      qualityScore: 0,
      httpStatus,
      endpoint: url,
      errorKind: classifyGatewayError(msg, httpStatus),
      errorMsg: msg.slice(0, 140)
    };
  }
}
async function runBatchQualityBench(ctx, candidates, onProgress) {
  const existing = loadSavedQualityBench();
  const next = { ...existing };
  const total = candidates.length;
  let done = 0;
  const queue = [...candidates];
  const worker = async () => {
    while (queue.length > 0) {
      const item = queue.shift();
      if (!item) break;
      const res = await runModelQualityProbe(ctx, item.model, item.group);
      next[item.model] = res;
      done += 1;
      try {
        onProgress == null ? void 0 : onProgress(done, total, res);
      } catch {
      }
    }
  };
  await Promise.all([worker(), worker()]);
  await saveQualityBench(ctx, next);
  return next;
}
const TIER_OPTIONS = [
  { id: "geral", label: "Geral" },
  { id: "tier1_fast", label: "Tier 1 Rápido" },
  { id: "tier2_balanced", label: "Tier 2 Código" },
  { id: "tier3_frontier", label: "Tier 3 Frontier" },
  { id: "reasoning", label: "Raciocínio" },
  { id: "decision", label: "Decisão" }
];
const STRATEGY_OPTIONS = [
  { id: "balanced", label: "Balanceado" },
  { id: "speed", label: "Velocidade" },
  { id: "quality", label: "Máxima qualidade" },
  { id: "cost", label: "Menor custo" }
];
function safeCount(val) {
  if (typeof val === "number" && Number.isFinite(val)) return Math.max(0, Math.round(val));
  return null;
}
function formatControlPlaneSummaryBreakdown(summary) {
  if (!summary || typeof summary !== "object") return "0 auto, 0 VIP, 0 bloq.";
  const autoCount = safeCount(summary.autoEligibleCount);
  const vipCount = safeCount(summary.vipCount);
  const blockedCount = safeCount(summary.blockedCount);
  const parts = [];
  if (autoCount !== null) parts.push(`${autoCount} auto`);
  if (vipCount !== null) parts.push(`${vipCount} VIP`);
  if (blockedCount !== null) parts.push(`${blockedCount} bloq.`);
  if (parts.length === 0) return "Sem classificação ainda";
  return parts.join(", ");
}
function fmtMs(ms) {
  if (ms === null || ms === void 0 || !Number.isFinite(ms)) return "—";
  if (ms >= 1e3) {
    return `${(ms / 1e3).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;
  }
  return `${Math.round(ms)} ms`;
}
function fmtUsdPtBr(val, decimals) {
  return `US$ ${val.toLocaleString("pt-BR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })}`;
}
function fmtCost(usd, opts) {
  if (opts == null ? void 0 : opts.isFree) return "Grátis";
  if (Number.isFinite(usd) && usd > 0) {
    if (usd < 1e-3) return `${fmtUsdPtBr(usd * 1e3, 2)}/1k`;
    return fmtUsdPtBr(usd, 4);
  }
  if (typeof (opts == null ? void 0 : opts.estimatedProbeUsd) === "number" && opts.estimatedProbeUsd > 0) {
    return `~${fmtUsdPtBr(opts.estimatedProbeUsd, 4)}`;
  }
  return "—";
}
function createModelRankingTabComponent(ctx, groups) {
  const React = ctx.react;
  const h = React.createElement;
  return function ModelRankingTab({
    models,
    disabledModels,
    modelTests,
    onTestSingleModel,
    onNotify,
    vipPolicy,
    onSetModelAccessMode,
    onQuickProtectVips,
    qualityBench,
    onUpdateQualityBench,
    quarantines,
    initialControlPlane
  }) {
    var _a, _b;
    const [selectedTier, setSelectedTier] = React.useState("geral");
    const [policy, setPolicy] = React.useState(() => loadSavedRoutingPolicy());
    const [usageByModel, setUsageByModel] = React.useState({});
    const [usageSampleSize, setUsageSampleSize] = React.useState(0);
    const [probingTop, setProbingTop] = React.useState(false);
    const [runningEval, setRunningEval] = React.useState(false);
    const [evalProgress, setEvalProgress] = React.useState(null);
    const [selectedAgentKey, setSelectedAgentKey] = React.useState("");
    const [applyingModel, setApplyingModel] = React.useState(null);
    const [onlyAutoEligible, setOnlyAutoEligible] = React.useState(false);
    const [searchFilter, setSearchFilter] = React.useState("");
    const [controlPlane, setControlPlane] = React.useState(() => initialControlPlane ?? null);
    const refreshControlPlane = React.useCallback(async () => {
      const host = ctx == null ? void 0 : ctx.host;
      if (typeof (host == null ? void 0 : host.readFile) !== "function") return;
      for (const p of ["~/.buzz/.scratch/model-control-plane.json", "/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"]) {
        try {
          const raw = await host.readFile(p);
          if (!raw) continue;
          const txt = typeof raw === "string" ? raw : new TextDecoder("utf-8").decode(raw instanceof Uint8Array ? raw : new Uint8Array(raw));
          const parsed = JSON.parse(txt);
          if (parsed && Array.isArray(parsed.models)) {
            setControlPlane(parsed);
            return;
          }
        } catch {
        }
      }
    }, []);
    React.useEffect(() => {
      refreshControlPlane();
    }, [refreshControlPlane]);
    const updatePolicy = (updater) => {
      setPolicy((prev) => {
        const next = updater(prev);
        saveRoutingPolicy(next);
        return next;
      });
    };
    const agentsList = React.useMemo(() => {
      var _a2, _b2;
      try {
        const snap = ((_b2 = (_a2 = ctx == null ? void 0 : ctx.agents) == null ? void 0 : _a2.snapshot) == null ? void 0 : _b2.call(_a2)) || {};
        const pool = [];
        const seen = /* @__PURE__ */ new Set();
        for (const list of [snap.running, snap.agents]) {
          if (!Array.isArray(list)) continue;
          for (const a of list) {
            if (!(a == null ? void 0 : a.key) || seen.has(a.key)) continue;
            seen.add(a.key);
            pool.push(a);
          }
        }
        return pool.sort((a, b) => String(a.name || a.key).localeCompare(String(b.name || b.key)));
      } catch {
        return [];
      }
    }, [models.length, applyingModel]);
    React.useEffect(() => {
      if (!selectedAgentKey && agentsList.length > 0) {
        setSelectedAgentKey(agentsList[0].key);
      }
    }, [agentsList, selectedAgentKey]);
    const refreshUsageTelemetry = React.useCallback(async () => {
      const loaded = await loadGatewayUsageByModel(ctx);
      setUsageByModel(loaded.byModel);
      setUsageSampleSize(loaded.sampleSize);
    }, []);
    React.useEffect(() => {
      refreshUsageTelemetry();
    }, [refreshUsageTelemetry]);
    const snapshot = React.useMemo(() => {
      return buildModelRankingSnapshot({
        catalogModels: models,
        groups,
        usageByModel,
        usageSampleSize,
        liveProbes: modelTests,
        disabledModels,
        tier: selectedTier,
        policy,
        vipPolicy,
        qualityBench,
        quarantines,
        controlPlaneModels: Array.isArray(controlPlane == null ? void 0 : controlPlane.models) ? controlPlane.models : void 0,
        controlPlaneTierLadders: (controlPlane == null ? void 0 : controlPlane.tierFallbackGroups) && typeof controlPlane.tierFallbackGroups === "object" ? controlPlane.tierFallbackGroups : void 0
      });
    }, [models, usageByModel, usageSampleSize, modelTests, disabledModels, selectedTier, policy, vipPolicy, qualityBench, quarantines, controlPlane]);
    React.useEffect(() => {
      if (snapshot.models.length === 0) return;
      persistModelRankingSnapshot(ctx, snapshot);
    }, [snapshot]);
    const visibleRows = React.useMemo(() => {
      const q = searchFilter.trim().toLowerCase();
      return snapshot.models.filter((r) => {
        if (r.isDisabled) return false;
        if (policy.forceFree && !r.isFree) return false;
        if (onlyAutoEligible && !r.eligibleForAuto) return false;
        if (q && !r.model.toLowerCase().includes(q)) return false;
        return true;
      }).slice(0, 40);
    }, [snapshot, policy.forceFree, onlyAutoEligible, searchFilter]);
    const activeWinner = snapshot.bestByTier[selectedTier] || null;
    const pinnedForTier = policy.tierPins[selectedTier] || null;
    const toggleAutoAssignBlock = (modelId) => {
      updatePolicy((prev) => {
        const lower = modelId.toLowerCase();
        const exists = prev.autoAssignBlocked.some((m) => m.toLowerCase() === lower);
        const nextBlocked = exists ? prev.autoAssignBlocked.filter((m) => m.toLowerCase() !== lower) : [...prev.autoAssignBlocked, modelId];
        return { ...prev, autoAssignBlocked: nextBlocked };
      });
    };
    const togglePinForTier = (modelId) => {
      updatePolicy((prev) => {
        const nextPins = { ...prev.tierPins };
        if (nextPins[selectedTier] === modelId) {
          delete nextPins[selectedTier];
        } else {
          nextPins[selectedTier] = modelId;
        }
        return { ...prev, tierPins: nextPins };
      });
    };
    const handleProbeTopCandidates = async () => {
      const topToTest = visibleRows.slice(0, 6);
      if (topToTest.length === 0) return;
      setProbingTop(true);
      onNotify({ type: "info", text: `Testando saúde HTTP 200 dos top ${topToTest.length} modelos...` });
      try {
        await Promise.all(topToTest.map((row) => onTestSingleModel(row.model)));
        await refreshUsageTelemetry();
        onNotify({ type: "success", text: `Ranking e políticas sincronizados com o OrgFy e agentes.` });
      } finally {
        setProbingTop(false);
      }
    };
    const handleRunManualEval = async () => {
      const topToEval = visibleRows.slice(0, 8);
      if (topToEval.length === 0) return;
      setRunningEval(true);
      setEvalProgress(`Eval 0/${topToEval.length}`);
      onNotify({
        type: "info",
        text: `Rodando Eval de Qualidade & Tool-Calling nos top ${topToEval.length} modelos...`
      });
      try {
        const candidates = topToEval.map((row) => ({
          model: row.model,
          group: groups[row.group] || inferCanonicalGroupForModel(row.model, groups)
        }));
        const updated = await runBatchQualityBench(ctx, candidates, (done, total) => {
          setEvalProgress(`Eval ${done}/${total}`);
        });
        onUpdateQualityBench == null ? void 0 : onUpdateQualityBench(updated);
        await syncQualityBenchToOrgfyEval(ctx, updated);
        await refreshUsageTelemetry();
        const testedSlice = topToEval.map((r) => updated[r.model]).filter(Boolean);
        const approved = testedSlice.filter((r) => r.online && r.toolCallOk).length;
        onNotify({
          type: "success",
          text: `Eval concluído: ${approved}/${testedSlice.length} aprovados em Tool-Calling. Ranking e OrgFy atualizados.`
        });
      } catch (err) {
        onNotify({ type: "error", text: `Erro no Eval manual: ${(err == null ? void 0 : err.message) || err}` });
      } finally {
        setRunningEval(false);
        setEvalProgress(null);
      }
    };
    const handleApplyModel = async (modelId, groupId) => {
      const agentsApi = ctx == null ? void 0 : ctx.agents;
      const target = agentsList.find((a) => a.key === selectedAgentKey);
      if (!target || typeof (agentsApi == null ? void 0 : agentsApi.save) !== "function") {
        onNotify({ type: "error", text: "Selecione um agente para aplicar o modelo." });
        return;
      }
      setApplyingModel(modelId);
      try {
        const nextCfg = {
          ...target.config && typeof target.config === "object" ? target.config : {},
          model: modelId,
          provider: groupId
        };
        await agentsApi.save(target.key, { config: nextCfg });
        onNotify({ type: "success", text: `${target.name || target.key} atualizado para ${modelId}.` });
      } catch (err) {
        onNotify({ type: "error", text: `Falha ao aplicar: ${(err == null ? void 0 : err.message) || err}` });
      } finally {
        setApplyingModel(null);
      }
    };
    const cpSummary = (controlPlane == null ? void 0 : controlPlane.summary) || null;
    const cpModels = Array.isArray(controlPlane == null ? void 0 : controlPlane.models) ? controlPlane.models : [];
    const cpProviders = Array.isArray(controlPlane == null ? void 0 : controlPlane.providerHealth) ? controlPlane.providerHealth : [];
    const hasDecisionApi = typeof ((_a = ctx == null ? void 0 : ctx.decisions) == null ? void 0 : _a.decide) === "function";
    const approvedList = cpModels.filter((m) => m.evalApproved);
    const avgApprovedLat = approvedList.length > 0 ? Math.round(approvedList.reduce((acc, m) => acc + Number(m.latencyMs || 0), 0) / approvedList.length) : null;
    return h(
      "div",
      { style: { display: "flex", flexDirection: "column", gap: "14px" } },
      // 0. Dashboard SOTA Eval-First Control Plane (KPIs + Gráficos SVG nativos)
      cpSummary && h(
        "div",
        { "data-nm-sota-dashboard": "true", style: { display: "flex", flexDirection: "column", gap: "12px" } },
        h(
          "div",
          { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "10px" } },
          [
            {
              label: "Aprovados no eval",
              val: `${safeCount(cpSummary.approvedCount) ?? 0}/${safeCount(cpSummary.totalEvaluated) ?? 0}`,
              sub: formatControlPlaneSummaryBreakdown(cpSummary),
              tone: "ok"
            },
            {
              label: "Sucesso real em 24h",
              val: typeof cpSummary.prodSuccessRate24hPct === "number" && Number.isFinite(cpSummary.prodSuccessRate24hPct) ? `${cpSummary.prodSuccessRate24hPct.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%` : "—",
              sub: `${(safeCount(cpSummary.prodTurns24h) ?? 0).toLocaleString("pt-BR")} turnos, ${safeCount(cpSummary.prodErrors24h) ?? 0} erros`,
              tone: (cpSummary.prodSuccessRate24hPct ?? 100) >= 95 ? "ok" : "warn"
            },
            {
              label: "Latência média (aprovados)",
              val: fmtMs(avgApprovedLat),
              sub: "12 ferramentas, schema ≥ 80%",
              tone: "neutral"
            },
            {
              label: "Roteamento e decisão",
              val: hasDecisionApi ? "Decision API" : "Eval-First",
              sub: policy.forceFree ? "Modo :free ativo" : `Auto #1: ${((_b = controlPlane == null ? void 0 : controlPlane.bestByTier) == null ? void 0 : _b.geral) || "—"}`,
              tone: "accent"
            }
          ].map(
            (k) => h(
              "div",
              { key: k.label, className: "nm-card-pad", style: { padding: "11px 13px" } },
              h("div", { style: { fontSize: "11.5px", fontWeight: 500, color: "var(--nm-muted)" } }, k.label),
              h("div", { className: "nm-num", style: { fontSize: "18px", fontWeight: 700, marginTop: "4px", color: k.tone === "ok" ? "var(--nm-ok)" : k.tone === "warn" ? "var(--nm-warn)" : "var(--nm-fg)" } }, k.val),
              h("div", { style: { fontSize: "11px", color: "var(--nm-muted)", marginTop: "2px" } }, k.sub)
            )
          )
        ),
        h(
          "div",
          { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "12px" } },
          // Gráfico 1: SVG Eval Score × Latência × Sucesso 24h (Top 8)
          h(
            "div",
            { className: "nm-card-pad", style: { display: "flex", flexDirection: "column", gap: "8px", padding: "12px 14px" } },
            h(
              "div",
              { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
              h("span", { style: { fontSize: "12.5px", fontWeight: 600 } }, "Eval SOTA v2 (score, latência e prod 24h)"),
              h("span", { className: "nm-num", style: { fontSize: "10.5px", color: "var(--nm-muted)" } }, "0–100 pts")
            ),
            h(
              "svg",
              { viewBox: "0 0 440 212", style: { width: "100%", height: "212px", display: "block" }, role: "img", "aria-label": "Ranking Eval Score por modelo" },
              cpModels.slice(0, 8).map((m, i) => {
                var _a2;
                const y = 8 + i * 25;
                const score = Math.max(0, Math.min(100, Number(m.evalScore || 0)));
                const barW = Math.max(4, score / 100 * 190);
                const color = !m.online ? "var(--nm-danger)" : m.policyState === "blocked" ? "var(--nm-warn)" : m.policyState === "vip" ? "var(--nm-primary)" : "var(--nm-ok)";
                const shortName = String(m.model || "").split("/").pop() || m.model;
                const label = shortName.length > 22 ? shortName.slice(0, 20) + "…" : shortName;
                const prodPct = (_a2 = m.prod24h) == null ? void 0 : _a2.successRate24hPct;
                return h(
                  "g",
                  { key: m.model },
                  h("text", { x: 0, y: y + 12, fill: "var(--text-secondary, var(--nm-fg-secondary))", fontSize: "10.5", style: { fontFamily: "inherit" } }, label),
                  h("rect", { x: 150, y: y + 2, width: 190, height: 13, rx: 4, fill: "var(--surface-inset, var(--nm-inset))" }),
                  h("rect", { x: 150, y: y + 2, width: barW, height: 13, rx: 4, fill: color }),
                  h(
                    "text",
                    { x: 348, y: y + 12, fill: "var(--text-primary, var(--nm-fg))", fontSize: "10", style: { fontFamily: "inherit", fontVariantNumeric: "tabular-nums" } },
                    `${score.toFixed(1)}, ${fmtMs(m.latencyMs)}${typeof prodPct === "number" ? `, ${Math.round(prodPct)}%` : ""}`
                  )
                );
              })
            )
          ),
          // Gráfico 2: Saúde por Provedor (Provider Health Matrix)
          h(
            "div",
            { className: "nm-card-pad", style: { display: "flex", flexDirection: "column", gap: "10px", padding: "12px 14px" } },
            h(
              "div",
              { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
              h("span", { style: { fontSize: "12.5px", fontWeight: 600 } }, "Saúde por provedor (API NexusMind)"),
              h("span", { className: "nm-num", style: { fontSize: "10.5px", color: "var(--nm-muted)" } }, `${cpProviders.length} provedores`)
            ),
            cpProviders.map((p) => {
              const pct = Math.max(0, Math.min(100, Number(p.healthPct || 0)));
              const toneColor2 = pct >= 70 ? "var(--nm-ok)" : pct >= 40 ? "var(--nm-warn)" : "var(--nm-danger)";
              return h(
                "div",
                { key: p.provider, style: { display: "flex", flexDirection: "column", gap: "4px" } },
                h(
                  "div",
                  { style: { display: "flex", justifyContent: "space-between", fontSize: "11.5px" } },
                  h("span", { style: { fontWeight: 600 } }, String(p.provider || "").replace("nexusmind_", "")),
                  h("span", { className: "nm-num", style: { color: "var(--nm-muted)", fontSize: "10.5px" } }, `${safeCount(p.approved) ?? 0}/${safeCount(p.total) ?? 0} aprov., ${safeCount(p.online) ?? 0} online, ${fmtMs(p.avgLatencyMs)}`)
                ),
                h(
                  "div",
                  { style: { height: "8px", borderRadius: "999px", backgroundColor: "var(--surface-inset, var(--nm-inset))", overflow: "hidden" } },
                  h("div", { style: { width: `${Math.max(4, pct)}%`, height: "100%", borderRadius: "999px", backgroundColor: toneColor2 } })
                )
              );
            }),
            h(
              "div",
              { style: { marginTop: "auto", paddingTop: "8px", borderTop: "1px solid var(--nm-border)", fontSize: "10.5px", color: "var(--nm-muted)", display: "flex", justifyContent: "space-between" } },
              h("span", null, "Hard Gate: Tool Call ≥ 80% + Schema ≥ 80% + Score ≥ 80"),
              h("span", { className: "nm-mono" }, (controlPlane == null ? void 0 : controlPlane.evalVersion) || "sota-v2")
            )
          )
        )
      ),
      // 1. Barra compacta de Tier + Critérios de Roteamento (CodeDen + Buzz Theme)
      h(
        "div",
        {
          className: "nm-card-pad",
          style: { display: "flex", flexDirection: "column", gap: "10px", padding: "12px 14px" }
        },
        // Linha 1: Tiers + Ação de Healthcheck
        h(
          "div",
          { style: { display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" } },
          h(
            "div",
            { className: "nm-segmented", style: { flexWrap: "nowrap", overflowX: "auto", maxWidth: "100%" } },
            TIER_OPTIONS.map((t) => {
              const active = selectedTier === t.id;
              return h(
                "button",
                {
                  key: t.id,
                  type: "button",
                  className: "nm-seg-btn",
                  "data-active": active ? "true" : "false",
                  onClick: () => setSelectedTier(t.id)
                },
                t.label
              );
            })
          ),
          h(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
            onQuickProtectVips && h(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "soft",
                onClick: onQuickProtectVips
              },
              "Proteger VIPs"
            ),
            h(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "soft",
                "data-run-manual-eval": "true",
                onClick: handleRunManualEval,
                disabled: runningEval || probingTop || visibleRows.length === 0,
                title: "Testa Tool-Calling, integridade e latência dos top 8 modelos e atualiza o Ranking + OrgFy"
              },
              runningEval ? evalProgress || "Rodando Eval..." : "Rodar Eval (Top 8)"
            ),
            h(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "primary",
                onClick: handleProbeTopCandidates,
                disabled: probingTop || runningEval
              },
              probingTop ? "Testando..." : "Testar Top 6"
            )
          )
        ),
        // Linha 2: Critérios de Política (Estratégia, Teto de Custo, Forçar :free, Busca)
        h(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "10px",
              paddingTop: "8px",
              borderTop: "1px solid var(--border-primary, var(--nm-border))"
            }
          },
          h(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
            // Estratégia
            h(
              "label",
              { style: { display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "11.5px", color: "var(--text-secondary, var(--nm-muted))" } },
              "Critério:",
              h(
                "select",
                {
                  className: "nm-select",
                  value: policy.strategy,
                  onChange: (e) => updatePolicy((p) => ({ ...p, strategy: e.target.value })),
                  style: {
                    backgroundColor: "var(--surface-inset, var(--nm-inset))",
                    color: "var(--text-primary, var(--nm-fg))",
                    border: "1px solid var(--border-primary, var(--nm-border))",
                    borderRadius: "6px",
                    padding: "4px 8px",
                    fontSize: "11.5px"
                  }
                },
                STRATEGY_OPTIONS.map((s) => h("option", { key: s.id, value: s.id }, s.label))
              )
            ),
            // Teto de custo por requisição
            h(
              "label",
              { style: { display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "11.5px", color: "var(--text-secondary, var(--nm-muted))" } },
              "Teto custo/req:",
              h(
                "select",
                {
                  className: "nm-select",
                  value: policy.maxCostPerReqUsd === null ? "" : String(policy.maxCostPerReqUsd),
                  onChange: (e) => {
                    const v = e.target.value ? Number(e.target.value) : null;
                    updatePolicy((p) => ({ ...p, maxCostPerReqUsd: v }));
                  },
                  style: {
                    backgroundColor: "var(--surface-inset, var(--nm-inset))",
                    color: "var(--text-primary, var(--nm-fg))",
                    border: "1px solid var(--border-primary, var(--nm-border))",
                    borderRadius: "6px",
                    padding: "4px 8px",
                    fontSize: "11.5px"
                  }
                },
                h("option", { value: "" }, "Sem teto"),
                h("option", { value: "0.005" }, "≤ US$ 0,005"),
                h("option", { value: "0.02" }, "≤ US$ 0,020"),
                h("option", { value: "0.05" }, "≤ US$ 0,050")
              )
            ),
            // Toggle Forçar :free (explicitamente pedido)
            h(
              "label",
              {
                style: {
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "11px",
                  padding: "4px 9px",
                  borderRadius: "7px",
                  cursor: "pointer",
                  border: `1px solid ${policy.forceFree ? "var(--nm-primary-border)" : "var(--nm-border)"}`,
                  backgroundColor: policy.forceFree ? "var(--nm-primary-soft)" : "transparent",
                  color: policy.forceFree ? "var(--nm-primary-text)" : "var(--nm-fg-secondary)",
                  fontWeight: policy.forceFree ? "600" : "500"
                }
              },
              h("input", {
                type: "checkbox",
                className: "nm-check",
                checked: policy.forceFree,
                onChange: (e) => updatePolicy((p) => ({ ...p, forceFree: Boolean(e.target.checked) }))
              }),
              "Forçar modelos :free"
            ),
            // Filtro elegíveis para auto-designação
            h(
              "label",
              { style: { display: "inline-flex", alignItems: "center", gap: "5px", fontSize: "11px", color: "var(--nm-muted)", cursor: "pointer" } },
              h("input", {
                type: "checkbox",
                className: "nm-check",
                checked: onlyAutoEligible,
                onChange: (e) => setOnlyAutoEligible(Boolean(e.target.checked))
              }),
              "Só elegíveis (Auto)"
            )
          ),
          h("input", {
            type: "text",
            className: "nm-input",
            placeholder: "Filtrar modelo...",
            value: searchFilter,
            onChange: (e) => setSearchFilter(e.target.value),
            style: { width: "170px", fontSize: "11.5px" }
          })
        )
      ),
      // 2. Faixa única do Modelo #1 Eleito + Aplicação Direta (com acento herdado do Buzz)
      h(
        "div",
        {
          className: "nm-card-pad",
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px",
            padding: "11px 14px",
            borderColor: activeWinner ? "var(--nm-primary-border)" : "var(--nm-border)"
          }
        },
        h(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
          h(
            "span",
            { className: "nm-pill", "data-tone": "accent" },
            (activeWinner == null ? void 0 : activeWinner.pinned) ? "Fixado" : "Auto #1"
          ),
          h(
            "span",
            { className: "nm-mono", style: { fontSize: "13px", fontWeight: "700", color: "var(--nm-fg)" } },
            activeWinner ? activeWinner.model : "Nenhum elegível"
          ),
          activeWinner && h(
            "span",
            { className: "nm-num", style: { fontSize: "11.5px", color: "var(--nm-muted)" } },
            `score ${activeWinner.score}, ${activeWinner.calls.toLocaleString("pt-BR")} reqs, ${fmtCost(activeWinner.avgCostUsd)}`
          ),
          h(
            "span",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `(${usageSampleSize.toLocaleString("pt-BR")} chamadas, ${policy.autoAssignBlocked.length} bloqueados p/ auto)`
          )
        ),
        agentsList.length > 0 && h(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px" } },
          h(
            "select",
            {
              className: "nm-select",
              value: selectedAgentKey,
              onChange: (e) => setSelectedAgentKey(e.target.value),
              style: { fontSize: "11.5px" }
            },
            agentsList.map(
              (a) => {
                var _a2;
                return h("option", { key: a.key, value: a.key }, `${a.name || a.key} (${((_a2 = a.config) == null ? void 0 : _a2.model) || "padrão"})`);
              }
            )
          ),
          activeWinner && h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "soft",
              onClick: () => handleApplyModel(activeWinner.model, activeWinner.group),
              disabled: applyingModel !== null,
              style: { padding: "5px 10px", fontSize: "11.5px" }
            },
            "Aplicar #1"
          )
        )
      ),
      // 3. Tabela minimalista de Ranking + Controle de Auto-Designação por Modelo
      h(
        "div",
        { className: "nm-card", style: { overflowX: "auto" } },
        h(
          "table",
          { className: "nm-table" },
          h(
            "thead",
            null,
            h(
              "tr",
              {
                style: {
                  borderBottom: "1px solid var(--border-primary, var(--nm-border))",
                  textAlign: "left",
                  color: "var(--text-secondary, var(--nm-muted))",
                  fontSize: "11.5px"
                }
              },
              ["#", "Modelo", "Auto-designação", "Score", "Na escada", "Estado", "Chamadas", "Latência p50", "Custo", "Ações"].map(
                (col) => h("th", { key: col, style: { padding: "9px 12px", fontWeight: "600" } }, col)
              )
            )
          ),
          h(
            "tbody",
            null,
            visibleRows.length === 0 ? h(
              "tr",
              null,
              h(
                "td",
                { colSpan: 10, style: { padding: "24px", textAlign: "center", color: "var(--text-secondary, var(--nm-muted))" } },
                "Nenhum modelo corresponde aos critérios atuais."
              )
            ) : visibleRows.map((row, idx) => {
              var _a2;
              const isPinned = pinnedForTier === row.model;
              const ledTone = row.quarantined ? "danger" : row.online === true ? "ok" : row.online === false ? "danger" : "idle";
              const healthLabel = row.quarantined ? "Quarentena" : row.online === true ? "Online" : row.online === false ? "Erro" : "Sem teste";
              const healthColor = row.quarantined ? "var(--nm-danger)" : row.online === true ? "var(--nm-ok)" : row.online === false ? "var(--nm-danger)" : "var(--text-secondary, var(--nm-muted))";
              return h(
                "tr",
                {
                  key: row.model,
                  style: {
                    borderBottom: "1px solid var(--border-primary, var(--nm-border))",
                    opacity: row.autoAssignBlocked ? 0.65 : 1
                  }
                },
                h("td", { className: "nm-num", style: { padding: "8px 12px", color: "var(--text-secondary, var(--nm-muted))" } }, `${idx + 1}`),
                h(
                  "td",
                  { style: { padding: "8px 12px", fontWeight: "500", color: "var(--text-primary, var(--nm-fg))" } },
                  h("span", null, row.model),
                  h(
                    "span",
                    { style: { marginLeft: "6px", fontSize: "11px", color: "var(--text-secondary, var(--nm-muted))" } },
                    row.group.replace("nexusmind_", "")
                  ),
                  row.isFree && h(
                    "span",
                    { className: "nm-pill", style: { marginLeft: "6px", fontSize: "10px", padding: "1px 6px" } },
                    "Grátis"
                  ),
                  isPinned && h(
                    "span",
                    { className: "nm-pill", "data-tone": "accent", style: { marginLeft: "6px", fontSize: "10px", padding: "1px 6px" } },
                    "Fixado"
                  )
                ),
                // Controle 1-clique em 3 estados: Auto | VIP | Bloq.
                h(
                  "td",
                  { style: { padding: "8px 12px" } },
                  onSetModelAccessMode ? h(
                    "div",
                    { className: "nm-mode-group" },
                    [
                      { id: "auto", label: "Auto" },
                      { id: "vip", label: "VIP" },
                      { id: "blocked", label: "Bloq." }
                    ].map(
                      (opt) => h(
                        "button",
                        {
                          key: opt.id,
                          type: "button",
                          className: "nm-mode-btn",
                          "data-active": row.accessMode === opt.id ? opt.id : void 0,
                          onClick: () => onSetModelAccessMode(row.model, opt.id),
                          title: opt.id === "auto" ? "Liberado para pool automático dos agentes" : opt.id === "vip" ? "Reservado apenas para Iris e Conselho" : "Bloqueado para roteamento automático"
                        },
                        opt.label
                      )
                    )
                  ) : h(
                    "button",
                    {
                      onClick: () => toggleAutoAssignBlock(row.model),
                      className: "nm-btn",
                      style: { padding: "3px 8px", fontSize: "11px" }
                    },
                    row.autoAssignBlocked ? "Bloq." : "Auto"
                  )
                ),
                h(
                  "td",
                  { className: "nm-num", style: { padding: "8px 12px", fontWeight: "600", color: "var(--nm-fg)" } },
                  `${row.score}`,
                  row.toolCallOk !== null && h(
                    "span",
                    {
                      className: "nm-pill",
                      "data-tone": row.toolCallOk ? "ok" : "danger",
                      style: { marginLeft: "6px", fontSize: "9.5px", padding: "1px 5px" },
                      title: row.toolCallOk ? "Tool-Calling validado" : "Falha no Tool-Calling"
                    },
                    row.toolCallOk ? "TC" : "TC!"
                  )
                ),
                h(
                  "td",
                  {
                    style: { padding: "8px 12px", fontSize: "11px", maxWidth: "220px" },
                    title: row.inLadder ? `Ativo na escada do Control Plane${row.ladderTiers.length ? ` (${row.ladderTiers.join(", ")})` : ""}` : row.ladderExclusionReason || "Fora da escada"
                  },
                  row.inLadder ? h(
                    "span",
                    { className: "nm-pill", "data-tone": "ok", style: { fontSize: "10px", padding: "1px 6px" } },
                    "Sim"
                  ) : h(
                    "div",
                    { style: { display: "flex", flexDirection: "column", gap: "2px", alignItems: "flex-start" } },
                    h(
                      "span",
                      {
                        className: "nm-pill",
                        "data-tone": row.ladderExclusionReason === "VIP" ? "accent" : row.ladderExclusionReason === "bloqueado" ? "warn" : "danger",
                        style: { fontSize: "10px", padding: "1px 6px" }
                      },
                      "Não"
                    ),
                    row.ladderExclusionReason && h(
                      "span",
                      {
                        style: {
                          fontSize: "10.5px",
                          color: "var(--text-secondary, var(--nm-muted))",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          maxWidth: "200px",
                          display: "inline-block"
                        }
                      },
                      row.ladderExclusionReason
                    )
                  )
                ),
                h(
                  "td",
                  { className: "nm-num", style: { padding: "8px 12px", fontSize: "11.5px", color: healthColor, whiteSpace: "nowrap" } },
                  h(
                    "span",
                    { style: { display: "inline-flex", alignItems: "center", gap: "6px" } },
                    h("span", { className: "nm-led", "data-tone": ledTone === "idle" ? void 0 : ledTone }),
                    healthLabel
                  )
                ),
                h("td", { className: "nm-num", style: { padding: "8px 12px", color: "var(--text-secondary, var(--nm-fg-secondary))" } }, row.calls > 0 ? row.calls.toLocaleString("pt-BR") : "—"),
                h("td", { className: "nm-num", style: { padding: "8px 12px", color: "var(--text-secondary, var(--nm-muted))" } }, fmtMs(row.avgFirstTokenMs ?? row.avgDurationMs ?? row.pingLatencyMs)),
                h("td", { className: "nm-num", style: { padding: "8px 12px", color: "var(--text-secondary, var(--nm-muted))" } }, fmtCost(row.avgCostUsd, { isFree: row.isFree, estimatedProbeUsd: ((_a2 = qualityBench == null ? void 0 : qualityBench[row.model]) == null ? void 0 : _a2.estimatedCostUsd) ?? null })),
                h(
                  "td",
                  { style: { padding: "8px 12px", whiteSpace: "nowrap" } },
                  h(
                    "div",
                    { style: { display: "flex", gap: "5px" } },
                    h(
                      "button",
                      {
                        type: "button",
                        className: "nm-btn",
                        "data-variant": isPinned ? "soft" : "ghost",
                        onClick: () => togglePinForTier(row.model),
                        title: isPinned ? "Desafixar deste tier" : `Fixar como padrão para ${selectedTier}`,
                        style: { padding: "3px 8px", fontSize: "11px" }
                      },
                      isPinned ? "Desafixar" : "Fixar"
                    ),
                    h(
                      "button",
                      {
                        type: "button",
                        className: "nm-btn",
                        "data-variant": "ghost",
                        onClick: () => onTestSingleModel(row.model),
                        style: { padding: "3px 8px", fontSize: "11px" }
                      },
                      "Testar"
                    ),
                    agentsList.length > 0 && row.accessMode !== "blocked" && h(
                      "button",
                      {
                        type: "button",
                        className: "nm-btn",
                        "data-variant": "soft",
                        onClick: () => handleApplyModel(row.model, row.group),
                        disabled: applyingModel === row.model,
                        style: { padding: "3px 8px", fontSize: "11px", fontWeight: "600" }
                      },
                      applyingModel === row.model ? "..." : "Aplicar"
                    )
                  )
                )
              );
            })
          )
        )
      )
    );
  };
}
const NEXUSMIND_API_BASE_URL = "https://nexusmind.digital/api/v1";
const NEXUSMIND_MCP_ENDPOINT = `${NEXUSMIND_API_BASE_URL}/mcp`;
const NEXUSMIND_CACHE_PREFIX = "nm_api_cache_v2:";
function isMcpToken(token) {
  if (!token) return false;
  const trimmed = token.trim();
  return trimmed.startsWith("mcp_at_") || trimmed.startsWith("mcp_");
}
function buildQueryString(params) {
  if (!params) return "";
  const parts = [];
  for (const [key, rawVal] of Object.entries(params)) {
    if (rawVal === void 0 || rawVal === null || rawVal === "") continue;
    if (Array.isArray(rawVal)) {
      const cleaned = rawVal.filter((v) => v !== void 0 && v !== null && String(v) !== "");
      if (cleaned.length === 0) continue;
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(cleaned.map(String).join(","))}`);
    } else {
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(rawVal))}`);
    }
  }
  return parts.length > 0 ? `?${parts.join("&")}` : "";
}
function unwrapApiEnvelope(rawBody, httpStatus) {
  let parsed;
  try {
    parsed = rawBody ? JSON.parse(rawBody) : null;
  } catch {
    return {
      ok: false,
      error: {
        http_status: httpStatus,
        message: httpStatus >= 200 && httpStatus < 300 ? "Resposta JSON inválida da API" : `HTTP ${httpStatus}`
      }
    };
  }
  if (httpStatus < 200 || httpStatus >= 300) {
    const msg = parsed && typeof parsed.message === "string" && parsed.message || (parsed == null ? void 0 : parsed.error) && typeof parsed.error.message === "string" && parsed.error.message || `HTTP ${httpStatus}`;
    return {
      ok: false,
      error: {
        http_status: httpStatus,
        message: msg,
        code: typeof (parsed == null ? void 0 : parsed.code) === "number" ? parsed.code : void 0
      }
    };
  }
  if (parsed && typeof parsed === "object" && "code" in parsed) {
    const code = Number(parsed.code);
    if (Number.isFinite(code) && code !== 0) {
      return {
        ok: false,
        error: {
          http_status: httpStatus,
          code,
          message: typeof parsed.message === "string" && parsed.message ? parsed.message : `Erro da API (code ${code})`
        }
      };
    }
    if ("data" in parsed) {
      return { ok: true, data: parsed.data };
    }
  }
  return { ok: true, data: parsed };
}
function parseMcpToolResponse$1(rawBody, httpStatus) {
  var _a, _b, _c, _d, _e, _f, _g;
  if (httpStatus < 200 || httpStatus >= 300) {
    return {
      ok: false,
      error: { http_status: httpStatus, message: `MCP HTTP ${httpStatus}` }
    };
  }
  let jsonPayloadText = rawBody.trim();
  if (jsonPayloadText.startsWith("event:") || jsonPayloadText.startsWith("data:")) {
    const dataLines = jsonPayloadText.split(/\r?\n/).filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trim()).filter(Boolean);
    if (dataLines.length > 0) {
      jsonPayloadText = dataLines[dataLines.length - 1];
    }
  }
  let rpc;
  try {
    rpc = JSON.parse(jsonPayloadText);
  } catch {
    return {
      ok: false,
      error: { http_status: httpStatus, message: "Resposta MCP JSON inválida" }
    };
  }
  if (rpc == null ? void 0 : rpc.error) {
    return {
      ok: false,
      error: {
        http_status: httpStatus,
        code: typeof rpc.error.code === "number" ? rpc.error.code : void 0,
        message: rpc.error.message || "Erro JSON-RPC MCP"
      }
    };
  }
  if ((_a = rpc == null ? void 0 : rpc.result) == null ? void 0 : _a.isError) {
    const errText = ((_d = (_c = (_b = rpc.result) == null ? void 0 : _b.content) == null ? void 0 : _c[0]) == null ? void 0 : _d.text) || "MCP tool retornou isError";
    return {
      ok: false,
      error: { http_status: httpStatus, message: String(errText) }
    };
  }
  const innerText = (_g = (_f = (_e = rpc == null ? void 0 : rpc.result) == null ? void 0 : _e.content) == null ? void 0 : _f[0]) == null ? void 0 : _g.text;
  if (typeof innerText === "string" && innerText.trim()) {
    try {
      const inner = JSON.parse(innerText);
      if (inner && typeof inner === "object") {
        if ("result" in inner && inner.result && typeof inner.result === "object" && "data" in inner.result) {
          return { ok: true, data: inner.result.data };
        }
        if ("code" in inner && Number(inner.code) !== 0) {
          return {
            ok: false,
            error: {
              http_status: httpStatus,
              code: Number(inner.code),
              message: inner.message || `MCP erro code ${inner.code}`
            }
          };
        }
        if ("data" in inner) {
          return { ok: true, data: inner.data };
        }
        return { ok: true, data: inner };
      }
    } catch {
      return {
        ok: false,
        error: { http_status: httpStatus, message: "Conteúdo interno MCP inválido" }
      };
    }
  }
  if ((rpc == null ? void 0 : rpc.result) && typeof rpc.result === "object" && "structuredContent" in rpc.result) {
    const sc = rpc.result.structuredContent;
    if (sc && typeof sc === "object" && "data" in sc) {
      return { ok: true, data: sc.data };
    }
    return { ok: true, data: sc };
  }
  return {
    ok: false,
    error: { http_status: httpStatus, message: "Resposta MCP sem payload" }
  };
}
function formatDataAge(fetchedAt, nowMs = Date.now()) {
  if (!fetchedAt) return "sem data";
  const parsed = Date.parse(fetchedAt);
  if (!Number.isFinite(parsed)) return "sem data";
  const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1e3));
  if (diffSec < 45) return "agora";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `há ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  return `há ${diffDays} d`;
}
function formatResourceStatusLabel(state, nowMs = Date.now()) {
  var _a, _b, _c;
  if (state.status === "live") {
    const age = formatDataAge(state.fetched_at, nowMs);
    const via = state.source === "mcp" ? "MCP" : "ao vivo";
    return age === "agora" ? `${via} · agora` : `${via} · ${age}`;
  }
  if (state.status === "stale") {
    const age = formatDataAge(state.fetched_at, nowMs);
    const httpHint = ((_a = state.error) == null ? void 0 : _a.http_status) ? ` · HTTP ${state.error.http_status}` : "";
    return age === "agora" ? `desatualizado${httpHint}` : `desatualizado ${age}${httpHint}`;
  }
  if (state.status === "empty") {
    const age = formatDataAge(state.fetched_at, nowMs);
    return age === "agora" ? "sem registros · agora" : `sem registros · ${age}`;
  }
  if ((_b = state.error) == null ? void 0 : _b.http_status) {
    return `erro HTTP ${state.error.http_status}`;
  }
  return ((_c = state.error) == null ? void 0 : _c.message) ? `erro: ${state.error.message}` : "indisponível";
}
function createInitialResourceState(route, cacheKey, storage) {
  const store = resolveStorage(storage);
  if (cacheKey && store) {
    const cached = readCacheEntry(store, cacheKey);
    if (cached) {
      return {
        status: "stale",
        data: cached.data,
        fetched_at: cached.fetched_at,
        source: "cache",
        route
      };
    }
  }
  return {
    status: "empty",
    data: null,
    fetched_at: null,
    source: "none",
    route
  };
}
function resolveStorage(explicit) {
  if (explicit !== void 0) return explicit;
  try {
    if (typeof localStorage !== "undefined") return localStorage;
  } catch {
  }
  return null;
}
function readCacheEntry(storage, cacheKey) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(`${NEXUSMIND_CACHE_PREFIX}${cacheKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && typeof parsed.fetched_at === "string" && "data" in parsed) {
      return parsed;
    }
  } catch {
  }
  return null;
}
function writeCacheEntry(storage, cacheKey, entry) {
  if (!storage) return;
  try {
    storage.setItem(`${NEXUSMIND_CACHE_PREFIX}${cacheKey}`, JSON.stringify(entry));
  } catch {
  }
}
function createNexusMindApiClient(ctx, options) {
  const baseUrl = (options.baseUrl || NEXUSMIND_API_BASE_URL).replace(/\/+$/, "");
  const mcpUrl = options.mcpUrl || `${baseUrl}/mcp`;
  const timeoutMs = options.timeoutMs ?? 1e4;
  const nowFn = options.now || (() => /* @__PURE__ */ new Date());
  const userAgent = options.userAgent || "BuzzDesktop/NexusMindPlugin-v2";
  const storage = resolveStorage(options.storage);
  async function requestResource(params) {
    var _a;
    const qs = buildQueryString(params.query);
    const route = `${params.path}${qs}`;
    const fullUrl = `${baseUrl}${route}`;
    const cached = readCacheEntry(storage, params.cacheKey);
    const buildFailureState = (error) => {
      if (cached) {
        return {
          status: "stale",
          data: cached.data,
          fetched_at: cached.fetched_at,
          source: "cache",
          route,
          error
        };
      }
      return {
        status: "error",
        data: null,
        fetched_at: null,
        source: "none",
        route,
        error
      };
    };
    const buildSuccessState = (data, source) => {
      const fetched_at = nowFn().toISOString();
      writeCacheEntry(storage, params.cacheKey, { data, fetched_at, source });
      const empty = data === null || data === void 0 || (params.isEmpty ? params.isEmpty(data) : false);
      return {
        status: empty ? "empty" : "live",
        data,
        fetched_at,
        source,
        route
      };
    };
    if (!((_a = ctx == null ? void 0 : ctx.host) == null ? void 0 : _a.request)) {
      return buildFailureState({ http_status: null, message: "ctx.host.request indisponível" });
    }
    const rawToken = await options.getToken();
    const token = typeof rawToken === "string" ? rawToken.trim() : "";
    if (!token) {
      return buildFailureState({ http_status: 401, message: "Token de autenticação ausente" });
    }
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "User-Agent": userAgent
    };
    let serializedBody;
    if (params.method === "POST" && params.body !== void 0) {
      headers["Content-Type"] = "application/json";
      serializedBody = JSON.stringify(params.body);
    }
    let restError = null;
    try {
      const res = await ctx.host.request({
        url: fullUrl,
        method: params.method,
        headers,
        body: serializedBody,
        timeoutMs
      });
      const unwrapped = unwrapApiEnvelope(res.body, res.status);
      if (unwrapped.ok) {
        return buildSuccessState(unwrapped.data, "rest");
      }
      restError = unwrapped.error;
    } catch (err) {
      restError = {
        http_status: null,
        message: (err == null ? void 0 : err.message) ? String(err.message) : "Erro de rede ao consultar NexusMind"
      };
    }
    const shouldTryMcp = Boolean(params.mcpFallback) && (restError.http_status === 401 || restError.http_status === 403) && isMcpToken(token);
    if (shouldTryMcp && params.mcpFallback) {
      try {
        const mcpArgs = params.mcpFallback.buildArguments ? params.mcpFallback.buildArguments() : {};
        const mcpRes = await ctx.host.request({
          url: mcpUrl,
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Accept: "application/json, text/event-stream",
            "User-Agent": userAgent
          },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "tools/call",
            params: {
              name: params.mcpFallback.toolName,
              arguments: mcpArgs
            }
          }),
          timeoutMs
        });
        const parsedMcp = parseMcpToolResponse$1(mcpRes.body, mcpRes.status);
        if (parsedMcp.ok) {
          return buildSuccessState(parsedMcp.data, "mcp");
        }
        return buildFailureState(parsedMcp.error);
      } catch (err) {
        return buildFailureState({
          http_status: restError.http_status,
          message: (err == null ? void 0 : err.message) ? String(err.message) : restError.message
        });
      }
    }
    return buildFailureState(restError);
  }
  return {
    getUserProfile() {
      return requestResource({
        method: "GET",
        path: "/user/profile",
        cacheKey: "user_profile",
        mcpFallback: { toolName: "user_get_profile" }
      });
    },
    getWalletBalance() {
      return requestResource({
        method: "GET",
        path: "/wallet/balance",
        cacheKey: "wallet_balance"
      });
    },
    getPlatformQuotas() {
      return requestResource({
        method: "GET",
        path: "/user/platform-quotas",
        cacheKey: "user_platform_quotas",
        isEmpty: (d) => !Array.isArray(d == null ? void 0 : d.platform_quotas) || d.platform_quotas.length === 0
      });
    },
    getDashboardSnapshotV2(params) {
      const qs = buildQueryString(params);
      return requestResource({
        method: "GET",
        path: "/usage/dashboard/snapshot-v2",
        query: params,
        cacheKey: `dashboard_snapshot_v2:${qs || "default"}`
      });
    },
    getDashboardStats() {
      return requestResource({
        method: "GET",
        path: "/usage/dashboard/stats",
        cacheKey: "dashboard_stats",
        mcpFallback: { toolName: "user_get_dashboard" }
      });
    },
    getDashboardTrend(params) {
      const qs = buildQueryString(params);
      return requestResource({
        method: "GET",
        path: "/usage/dashboard/trend",
        query: params,
        cacheKey: `dashboard_trend:${qs || "default"}`,
        isEmpty: (d) => !Array.isArray(d == null ? void 0 : d.trend) || d.trend.length === 0
      });
    },
    getDashboardModels(params) {
      const qs = buildQueryString(params);
      return requestResource({
        method: "GET",
        path: "/usage/dashboard/models",
        query: params,
        cacheKey: `dashboard_models:${qs || "default"}`,
        isEmpty: (d) => !Array.isArray(d == null ? void 0 : d.models) || d.models.length === 0
      });
    },
    getUsageStats(params) {
      const qs = buildQueryString(params);
      return requestResource({
        method: "GET",
        path: "/usage/stats",
        query: params,
        cacheKey: `usage_stats:${qs || "default"}`,
        mcpFallback: {
          toolName: "user_get_usage_stats",
          buildArguments: () => params ? { query: params } : {}
        }
      });
    },
    listUsage(params) {
      const qs = buildQueryString(params);
      return requestResource({
        method: "GET",
        path: "/usage",
        query: params,
        cacheKey: `usage_list:${qs || "default"}`,
        isEmpty: (d) => !Array.isArray(d == null ? void 0 : d.items) || d.items.length === 0,
        mcpFallback: {
          toolName: "user_list_usage",
          buildArguments: () => params ? { query: params } : {}
        }
      });
    },
    listUsageErrors(params) {
      const qs = buildQueryString(params);
      return requestResource({
        method: "GET",
        path: "/usage/errors",
        query: params,
        cacheKey: `usage_errors:${qs || "default"}`,
        isEmpty: (d) => !Array.isArray(d == null ? void 0 : d.items) || d.items.length === 0
      });
    },
    listApiKeys(params) {
      const qs = buildQueryString(params);
      return requestResource({
        method: "GET",
        path: "/keys",
        query: params,
        cacheKey: `api_keys:${qs || "default"}`,
        isEmpty: (d) => !Array.isArray(d == null ? void 0 : d.items) || d.items.length === 0
      });
    },
    listAvailableGroups() {
      return requestResource({
        method: "GET",
        path: "/groups/available",
        cacheKey: "groups_available",
        isEmpty: (d) => !Array.isArray(d) || d.length === 0
      });
    },
    getUserGroupRates() {
      return requestResource({
        method: "GET",
        path: "/groups/rates",
        cacheKey: "groups_rates",
        isEmpty: (d) => !d || typeof d !== "object" || Object.keys(d).length === 0
      });
    },
    getApiKeysUsage(apiKeyIds) {
      const sortedIds = [...apiKeyIds].sort((a, b) => a - b);
      return requestResource({
        method: "POST",
        path: "/usage/dashboard/api-keys-usage",
        body: { api_key_ids: apiKeyIds },
        cacheKey: `api_keys_usage:${sortedIds.join(",") || "empty"}`,
        isEmpty: (d) => !(d == null ? void 0 : d.stats) || Object.keys(d.stats).length === 0
      });
    },
    listAvailableChannels() {
      return requestResource({
        method: "GET",
        path: "/channels/available",
        cacheKey: "channels_available",
        isEmpty: (d) => !Array.isArray(d) || d.length === 0
      });
    },
    getSubscriptionsSummary() {
      return requestResource({
        method: "GET",
        path: "/subscriptions/summary",
        cacheKey: "subscriptions_summary",
        isEmpty: (d) => !Array.isArray(d == null ? void 0 : d.subscriptions) || d.subscriptions.length === 0
      });
    },
    getChannelMonitorV2Snapshot(params) {
      const qs = buildQueryString(params);
      return requestResource({
        method: "GET",
        path: "/channel-monitor-v2/snapshot",
        query: params,
        cacheKey: `channel_monitor_v2_snapshot:${qs || "default"}`
      });
    }
  };
}
const SESSION_ID_PREFIX = "buzz-agent:";
const UNATTRIBUTED_AGENT = "não atribuído";
function extractAgentFromSessionId(sessionId) {
  if (typeof sessionId !== "string") return UNATTRIBUTED_AGENT;
  const raw = sessionId.trim();
  if (!raw || !raw.toLowerCase().startsWith(SESSION_ID_PREFIX)) {
    return UNATTRIBUTED_AGENT;
  }
  const rest = raw.slice(SESSION_ID_PREFIX.length);
  const colonIdx = rest.indexOf(":");
  const slug = (colonIdx === -1 ? rest : rest.slice(0, colonIdx)).trim().toLowerCase();
  return slug || UNATTRIBUTED_AGENT;
}
function computePercentile(values, p) {
  if (!Array.isArray(values) || values.length === 0) return null;
  const ordered = [...values].sort((a, b) => a - b);
  const n = ordered.length;
  const idx = Math.max(0, Math.min(n - 1, Math.ceil(p / 100 * n) - 1));
  const val = ordered[idx];
  return Number.isInteger(val) ? val : Math.round(val * 1e3) / 1e3;
}
function toNonNegInt(value) {
  if (typeof value === "boolean" || value == null) return 0;
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.trunc(num);
}
function toNonNegFloat(value) {
  if (typeof value === "boolean" || value == null) return 0;
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return num;
}
function toOptionalMs(value) {
  if (typeof value === "boolean" || value == null) return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}
function round6(value) {
  return Math.round(value * 1e6) / 1e6;
}
function isUsageLogError(entry) {
  if (!entry || typeof entry !== "object") return false;
  if (entry.is_error === true) return true;
  if (typeof entry.error === "string" && entry.error.trim().length > 0) return true;
  if (entry.error && typeof entry.error === "object" && Object.keys(entry.error).length > 0) {
    return true;
  }
  const st = String(entry.status || "").trim().toLowerCase();
  if (st === "error" || st === "failed" || st === "failure") return true;
  for (const rawCode of [entry.status_code, entry.http_status]) {
    if (typeof rawCode === "number" && Number.isFinite(rawCode) && rawCode >= 400) {
      return true;
    }
  }
  return false;
}
function createBucket() {
  return {
    requests: 0,
    errorCount: 0,
    inputTokens: 0,
    outputTokens: 0,
    cacheCreationTokens: 0,
    cacheReadTokens: 0,
    actualCost: 0,
    totalCost: 0,
    durations: [],
    firstTokens: []
  };
}
function accumulate(bucket, entry) {
  bucket.requests += 1;
  if (isUsageLogError(entry)) {
    bucket.errorCount += 1;
  }
  bucket.inputTokens += toNonNegInt(entry.input_tokens);
  bucket.outputTokens += toNonNegInt(entry.output_tokens);
  bucket.cacheCreationTokens += toNonNegInt(entry.cache_creation_tokens);
  bucket.cacheReadTokens += toNonNegInt(entry.cache_read_tokens);
  bucket.actualCost += toNonNegFloat(entry.actual_cost);
  bucket.totalCost += toNonNegFloat(entry.total_cost);
  const dur = toOptionalMs(entry.duration_ms);
  if (dur !== null) bucket.durations.push(dur);
  const ft = toOptionalMs(entry.first_token_ms);
  if (ft !== null) bucket.firstTokens.push(ft);
}
function finalizeBucket(bucket) {
  const reqs = bucket.requests;
  const errs = bucket.errorCount;
  const cacheTotal = bucket.cacheCreationTokens + bucket.cacheReadTokens;
  const totalTokens = bucket.inputTokens + bucket.outputTokens + cacheTotal;
  return {
    requests: reqs,
    error_count: errs,
    error_rate: reqs > 0 ? round6(errs / reqs) : 0,
    tokens: {
      input: bucket.inputTokens,
      output: bucket.outputTokens,
      cache_creation: bucket.cacheCreationTokens,
      cache_read: bucket.cacheReadTokens,
      cache: cacheTotal,
      total: totalTokens
    },
    actual_cost: round6(bucket.actualCost),
    total_cost: round6(bucket.totalCost),
    duration_ms: {
      p50: computePercentile(bucket.durations, 50),
      p95: computePercentile(bucket.durations, 95)
    },
    first_token_ms: {
      p50: computePercentile(bucket.firstTokens, 50),
      p95: computePercentile(bucket.firstTokens, 95)
    }
  };
}
function aggregateUsageByAgent(logs) {
  const buckets = /* @__PURE__ */ new Map();
  const overall = createBucket();
  let attributedRequests = 0;
  let unattributedRequests = 0;
  for (const entry of logs || []) {
    if (!entry || typeof entry !== "object") continue;
    const agent = extractAgentFromSessionId(entry.session_id);
    if (agent === UNATTRIBUTED_AGENT) {
      unattributedRequests += 1;
    } else {
      attributedRequests += 1;
    }
    let bucket = buckets.get(agent);
    if (!bucket) {
      bucket = createBucket();
      buckets.set(agent, bucket);
    }
    accumulate(bucket, entry);
    accumulate(overall, entry);
  }
  const agents = Array.from(buckets.entries()).map(([agent, bucket]) => ({
    agent,
    ...finalizeBucket(bucket)
  }));
  agents.sort((a, b) => {
    if (b.actual_cost !== a.actual_cost) return b.actual_cost - a.actual_cost;
    if (b.requests !== a.requests) return b.requests - a.requests;
    return a.agent < b.agent ? -1 : a.agent > b.agent ? 1 : 0;
  });
  const overallSummary = finalizeBucket(overall);
  return {
    agents,
    totals: {
      ...overallSummary,
      attributed_requests: attributedRequests,
      unattributed_requests: unattributedRequests
    }
  };
}
const OAUTH_TOKEN_URL = "https://nexusmind.digital/api/v1/mcp/oauth/token";
const PROACTIVE_REFRESH_MARGIN_SEC = 90;
const DEFAULT_TOKEN_LIFETIME_SEC = 600;
const SESSION_EXPIRED_MESSAGE = "Sessão expirada. Clique em Conectar conta";
const DEFAULT_ACCOUNT_LABEL = "Conta NexusMind";
const SESSION_FILE_PATHS = [
  "~/.buzz/.nexusmind_auth_session.json",
  "/Users/heltonfraga/.buzz/.nexusmind_auth_session.json"
];
function extractAccountIdentity(sessionData) {
  if (!sessionData || typeof sessionData !== "object") return null;
  const src = sessionData.account && typeof sessionData.account === "object" ? sessionData.account : sessionData;
  const id = typeof src.id === "number" && Number.isFinite(src.id) ? src.id : void 0;
  const username = typeof src.username === "string" && src.username.trim().length > 0 ? src.username.trim() : void 0;
  const email = typeof src.email === "string" && src.email.trim().length > 0 ? src.email.trim() : void 0;
  const updated_at = typeof src.updated_at === "number" && Number.isFinite(src.updated_at) ? src.updated_at : void 0;
  if (id === void 0 && !username && !email) return null;
  return {
    ...id !== void 0 ? { id } : {},
    ...username ? { username } : {},
    ...email ? { email } : {},
    ...updated_at !== void 0 ? { updated_at } : {}
  };
}
function resolveAccountDisplayLabel(profile, savedAccount) {
  const candidates = [
    profile == null ? void 0 : profile.username,
    profile == null ? void 0 : profile.email,
    savedAccount == null ? void 0 : savedAccount.username,
    savedAccount == null ? void 0 : savedAccount.email
  ];
  for (const c of candidates) {
    if (typeof c === "string" && c.trim().length > 0) {
      return c.trim();
    }
  }
  return DEFAULT_ACCOUNT_LABEL;
}
async function readPrivateSessionFile(ctx) {
  var _a;
  if (!((_a = ctx == null ? void 0 : ctx.host) == null ? void 0 : _a.readFile)) return null;
  for (const p of SESSION_FILE_PATHS) {
    try {
      const raw = await ctx.host.readFile(p);
      if (!raw) continue;
      const text = typeof raw === "string" ? raw : new TextDecoder().decode(raw);
      const data = JSON.parse(text);
      if (data && typeof data === "object") {
        return { path: p, data };
      }
    } catch {
    }
  }
  return null;
}
async function writePrivateSessionData(ctx, sessionData) {
  var _a, _b;
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem("nexusmind_mcp_token");
      localStorage.removeItem("nexusmind_auth_session");
    }
  } catch {
  }
  const serialized = JSON.stringify(sessionData, null, 2);
  if ((_a = ctx == null ? void 0 : ctx.host) == null ? void 0 : _a.spawn) {
    try {
      const pyScript = `
import os, json
path = os.path.expanduser("~/.buzz/.nexusmind_auth_session.json")
os.makedirs(os.path.dirname(path), exist_ok=True)
content = ${JSON.stringify(serialized)}
fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
with os.fdopen(fd, "w", encoding="utf-8") as f:
    f.write(content)
os.chmod(path, 0o600)
`;
      const proc = await ctx.host.spawn("python", { args: [pyScript] });
      const code = await proc.exited;
      if (code === 0) return true;
    } catch {
    }
  }
  for (const p of SESSION_FILE_PATHS) {
    try {
      if ((_b = ctx == null ? void 0 : ctx.host) == null ? void 0 : _b.writeFile) {
        await ctx.host.writeFile(p, serialized);
        return true;
      }
    } catch {
    }
  }
  return false;
}
function getSessionAccessToken(sessionData) {
  var _a;
  const tok = (sessionData == null ? void 0 : sessionData.access_token) || (sessionData == null ? void 0 : sessionData.token) || ((_a = sessionData == null ? void 0 : sessionData.token_data) == null ? void 0 : _a.access_token);
  return typeof tok === "string" ? tok.trim() : "";
}
function getSessionRefreshToken(sessionData) {
  var _a;
  const rt = ((_a = sessionData == null ? void 0 : sessionData.token_data) == null ? void 0 : _a.refresh_token) || (sessionData == null ? void 0 : sessionData.refresh_token);
  return typeof rt === "string" ? rt.trim() : "";
}
function getSessionClientId(sessionData) {
  var _a;
  const cid = (sessionData == null ? void 0 : sessionData.client_id) || ((_a = sessionData == null ? void 0 : sessionData.token_data) == null ? void 0 : _a.client_id);
  return typeof cid === "string" ? cid.trim() : "";
}
function getSessionUpdatedAtSec(sessionData) {
  var _a;
  const candidates = [
    (_a = sessionData == null ? void 0 : sessionData.token_data) == null ? void 0 : _a.updated_at,
    sessionData == null ? void 0 : sessionData.updated_at,
    sessionData == null ? void 0 : sessionData.started_at
  ];
  for (const v of candidates) {
    const n = Number(v);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return 0;
}
function getSessionExpiresInSec(sessionData) {
  var _a;
  const raw = ((_a = sessionData == null ? void 0 : sessionData.token_data) == null ? void 0 : _a.expires_in) ?? (sessionData == null ? void 0 : sessionData.expires_in);
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_TOKEN_LIFETIME_SEC;
}
function isInvalidGrantResponse(status, rawBody) {
  if (status !== 400 && status !== 401) return false;
  const text = String(rawBody || "").trim();
  if (!text) return false;
  try {
    const parsed = JSON.parse(text);
    const errCode = String((parsed == null ? void 0 : parsed.error) || (parsed == null ? void 0 : parsed.code) || "").toLowerCase();
    const errDesc = String((parsed == null ? void 0 : parsed.error_description) || (parsed == null ? void 0 : parsed.message) || "").toLowerCase();
    if (errCode === "invalid_grant" || errDesc.includes("invalid_grant")) {
      return true;
    }
  } catch {
  }
  return text.toLowerCase().includes("invalid_grant");
}
function createAccountSessionManager(ctx, opts = {}) {
  const tokenUrl = opts.tokenUrl || OAUTH_TOKEN_URL;
  const proactiveMarginSec = opts.proactiveMarginSec ?? PROACTIVE_REFRESH_MARGIN_SEC;
  const timeoutMs = opts.timeoutMs ?? 15e3;
  const userAgent = opts.userAgent ?? "BuzzDesktop/NexusMindPlugin";
  const nowMs = opts.now ?? (() => Date.now());
  let inFlightRefresh = null;
  let cachedSession = null;
  let sessionExpired = false;
  let expiredRefreshToken = null;
  const consumedRefreshTokens = /* @__PURE__ */ new Set();
  async function readLatestSession() {
    const fromDisk = await readPrivateSessionFile(ctx);
    const diskData = (fromDisk == null ? void 0 : fromDisk.data) ?? null;
    if (diskData && cachedSession) {
      const diskUpdated = getSessionUpdatedAtSec(diskData);
      const cacheUpdated = getSessionUpdatedAtSec(cachedSession);
      const diskRt = getSessionRefreshToken(diskData);
      const cacheRt = getSessionRefreshToken(cachedSession);
      if (diskUpdated > cacheUpdated || diskRt && diskRt !== cacheRt && !consumedRefreshTokens.has(diskRt)) {
        cachedSession = diskData;
      }
      return cachedSession;
    }
    if (diskData) {
      cachedSession = diskData;
      return diskData;
    }
    return cachedSession;
  }
  function clearExpiredIfNewSession(sessionData) {
    if (!sessionExpired || !sessionData) return;
    const rt = getSessionRefreshToken(sessionData);
    if (rt && rt !== expiredRefreshToken && !consumedRefreshTokens.has(rt)) {
      sessionExpired = false;
      expiredRefreshToken = null;
    }
  }
  async function performSingleFlightRefresh(sessionData, refreshToken, clientId) {
    var _a, _b;
    const account = extractAccountIdentity(sessionData);
    if (!((_a = ctx == null ? void 0 : ctx.host) == null ? void 0 : _a.request)) {
      return {
        token: null,
        expired: false,
        error: "ctx.host.request indisponível para renovar sessão",
        transientError: true,
        httpStatus: null,
        refreshed: false,
        account
      };
    }
    const formBody = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: clientId
    }).toString();
    try {
      const resp = await ctx.host.request({
        url: tokenUrl,
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
          "User-Agent": userAgent
        },
        body: formBody,
        timeoutMs
      });
      if (resp.status >= 200 && resp.status < 300 && resp.body) {
        let tokenInfo = null;
        try {
          tokenInfo = JSON.parse(resp.body);
        } catch {
          return {
            token: null,
            expired: false,
            error: "Resposta inválida ao renovar token OAuth",
            transientError: true,
            httpStatus: resp.status,
            refreshed: false,
            account
          };
        }
        const newAccessToken = typeof (tokenInfo == null ? void 0 : tokenInfo.access_token) === "string" ? tokenInfo.access_token.trim() : "";
        if (!newAccessToken) {
          return {
            token: null,
            expired: false,
            error: "Servidor OAuth não retornou access_token",
            transientError: true,
            httpStatus: resp.status,
            refreshed: false,
            account
          };
        }
        const newRefreshToken = typeof (tokenInfo == null ? void 0 : tokenInfo.refresh_token) === "string" && tokenInfo.refresh_token.trim().length > 0 ? tokenInfo.refresh_token.trim() : refreshToken;
        const expiresIn = typeof (tokenInfo == null ? void 0 : tokenInfo.expires_in) === "number" && tokenInfo.expires_in > 0 ? tokenInfo.expires_in : getSessionExpiresInSec(sessionData);
        const nowSec = Math.floor(nowMs() / 1e3);
        if (newRefreshToken !== refreshToken) {
          consumedRefreshTokens.add(refreshToken);
        }
        const nextSession = {
          ...sessionData,
          status: "authorized",
          client_id: clientId,
          access_token: newAccessToken,
          token: newAccessToken,
          updated_at: nowSec,
          token_data: {
            ...sessionData.token_data && typeof sessionData.token_data === "object" ? sessionData.token_data : {},
            access_token: newAccessToken,
            refresh_token: newRefreshToken,
            expires_in: expiresIn,
            token_type: (tokenInfo == null ? void 0 : tokenInfo.token_type) || ((_b = sessionData == null ? void 0 : sessionData.token_data) == null ? void 0 : _b.token_type) || "Bearer",
            updated_at: nowSec
          },
          ...account ? { account } : {}
        };
        await writePrivateSessionData(ctx, nextSession);
        cachedSession = nextSession;
        sessionExpired = false;
        expiredRefreshToken = null;
        return {
          token: newAccessToken,
          expired: false,
          error: null,
          transientError: false,
          httpStatus: resp.status,
          refreshed: true,
          account
        };
      }
      if (isInvalidGrantResponse(resp.status, resp.body)) {
        consumedRefreshTokens.add(refreshToken);
        sessionExpired = true;
        expiredRefreshToken = refreshToken;
        return {
          token: null,
          expired: true,
          error: SESSION_EXPIRED_MESSAGE,
          transientError: false,
          httpStatus: resp.status,
          refreshed: false,
          account
        };
      }
      return {
        token: null,
        expired: false,
        error: `Falha temporária ao renovar sessão (HTTP ${resp.status})`,
        transientError: true,
        httpStatus: resp.status,
        refreshed: false,
        account
      };
    } catch (err) {
      return {
        token: null,
        expired: false,
        error: (err == null ? void 0 : err.message) ? String(err.message) : "Erro de rede ao renovar sessão",
        transientError: true,
        httpStatus: null,
        refreshed: false,
        account
      };
    }
  }
  async function getAccessTokenResult(reqOpts = {}) {
    if (inFlightRefresh) {
      return inFlightRefresh;
    }
    const sessionData = await readLatestSession();
    clearExpiredIfNewSession(sessionData);
    const account = extractAccountIdentity(sessionData);
    if (sessionExpired) {
      return {
        token: null,
        expired: true,
        error: SESSION_EXPIRED_MESSAGE,
        transientError: false,
        httpStatus: 401,
        refreshed: false,
        account
      };
    }
    if (!sessionData) {
      return {
        token: null,
        expired: false,
        error: null,
        transientError: false,
        httpStatus: null,
        refreshed: false,
        account: null
      };
    }
    const accessToken = getSessionAccessToken(sessionData);
    const refreshToken = getSessionRefreshToken(sessionData);
    const clientId = getSessionClientId(sessionData);
    const updatedAtSec = getSessionUpdatedAtSec(sessionData);
    const expiresInSec = getSessionExpiresInSec(sessionData);
    const nowSec = Math.floor(nowMs() / 1e3);
    const remainingSec = expiresInSec - (nowSec - updatedAtSec);
    const failedTok = typeof reqOpts.failedToken === "string" ? reqOpts.failedToken.trim() : "";
    if (reqOpts.force && failedTok && accessToken && accessToken !== failedTok && remainingSec >= proactiveMarginSec) {
      return {
        token: accessToken,
        expired: false,
        error: null,
        transientError: false,
        httpStatus: null,
        refreshed: true,
        account
      };
    }
    const canRefresh = Boolean(refreshToken && clientId);
    const needsProactiveRefresh = canRefresh && remainingSec < proactiveMarginSec;
    const shouldRefresh = Boolean(reqOpts.force || needsProactiveRefresh);
    if (!shouldRefresh) {
      return {
        token: accessToken || null,
        expired: false,
        error: null,
        transientError: false,
        httpStatus: null,
        refreshed: false,
        account
      };
    }
    if (!canRefresh) {
      return {
        token: reqOpts.force ? null : accessToken || null,
        expired: false,
        error: null,
        transientError: false,
        httpStatus: null,
        refreshed: false,
        account
      };
    }
    if (consumedRefreshTokens.has(refreshToken)) {
      return {
        token: null,
        expired: sessionExpired,
        error: sessionExpired ? SESSION_EXPIRED_MESSAGE : "Refresh token já utilizado",
        transientError: !sessionExpired,
        httpStatus: sessionExpired ? 401 : null,
        refreshed: false,
        account
      };
    }
    if (inFlightRefresh) {
      return inFlightRefresh;
    }
    const pending = performSingleFlightRefresh(sessionData, refreshToken, clientId).finally(() => {
      if (inFlightRefresh === pending) {
        inFlightRefresh = null;
      }
    });
    inFlightRefresh = pending;
    return pending;
  }
  async function getAccessToken(reqOpts = {}) {
    const res = await getAccessTokenResult(reqOpts);
    return res.token;
  }
  async function saveAccountIdentity(profile) {
    if (!profile || typeof profile !== "object") return false;
    const nextId = typeof profile.id === "number" && Number.isFinite(profile.id) ? profile.id : void 0;
    const nextUsername = typeof profile.username === "string" && profile.username.trim().length > 0 ? profile.username.trim() : void 0;
    const nextEmail = typeof profile.email === "string" && profile.email.trim().length > 0 ? profile.email.trim() : void 0;
    if (nextId === void 0 && !nextUsername && !nextEmail) return false;
    if (inFlightRefresh) {
      try {
        await inFlightRefresh;
      } catch {
      }
    }
    const current = await readLatestSession();
    if (!current || typeof current !== "object") return false;
    const existing = extractAccountIdentity(current);
    const mergedAccount = {
      ...(existing == null ? void 0 : existing.id) !== void 0 ? { id: existing.id } : {},
      ...(existing == null ? void 0 : existing.username) ? { username: existing.username } : {},
      ...(existing == null ? void 0 : existing.email) ? { email: existing.email } : {},
      ...nextId !== void 0 ? { id: nextId } : {},
      ...nextUsername ? { username: nextUsername } : {},
      ...nextEmail ? { email: nextEmail } : {},
      updated_at: Math.floor(nowMs() / 1e3)
    };
    if (existing && existing.id === mergedAccount.id && existing.username === mergedAccount.username && existing.email === mergedAccount.email) {
      return true;
    }
    const nextSession = {
      ...current,
      account: mergedAccount
    };
    const ok = await writePrivateSessionData(ctx, nextSession);
    if (ok) {
      cachedSession = nextSession;
    }
    return ok;
  }
  async function getSavedAccount() {
    const sessionData = await readLatestSession();
    return extractAccountIdentity(sessionData);
  }
  async function syncAuthorizedSession(partial) {
    var _a;
    if (inFlightRefresh) {
      try {
        await inFlightRefresh;
      } catch {
      }
    }
    const existing = ((_a = await readPrivateSessionFile(ctx)) == null ? void 0 : _a.data) || {};
    const nowSec = Math.floor(nowMs() / 1e3);
    const mergedTokenData = {
      ...existing.token_data && typeof existing.token_data === "object" ? existing.token_data : {},
      access_token: partial.access_token,
      ...partial.refresh_token ? { refresh_token: partial.refresh_token } : {},
      ...partial.expires_in ? { expires_in: partial.expires_in } : {},
      updated_at: nowSec
    };
    const nextSession = {
      ...existing,
      status: "authorized",
      access_token: partial.access_token,
      token: partial.access_token,
      ...partial.client_id ? { client_id: partial.client_id } : {},
      ...partial.source ? { source: partial.source } : {},
      updated_at: nowSec,
      token_data: mergedTokenData
    };
    sessionExpired = false;
    expiredRefreshToken = null;
    consumedRefreshTokens.clear();
    const ok = await writePrivateSessionData(ctx, nextSession);
    cachedSession = nextSession;
    return ok;
  }
  function reset() {
    inFlightRefresh = null;
    cachedSession = null;
    sessionExpired = false;
    expiredRefreshToken = null;
    consumedRefreshTokens.clear();
  }
  function getState() {
    return {
      expired: sessionExpired,
      error: sessionExpired ? SESSION_EXPIRED_MESSAGE : null,
      inFlight: Boolean(inFlightRefresh)
    };
  }
  return {
    getAccessToken,
    getAccessTokenResult,
    saveAccountIdentity,
    getSavedAccount,
    syncAuthorizedSession,
    reset,
    getState
  };
}
const _managersByCtx = /* @__PURE__ */ new WeakMap();
function getAccountSessionManager(ctx, opts) {
  if (ctx && (typeof ctx === "object" || typeof ctx === "function")) {
    let existing = _managersByCtx.get(ctx);
    if (!existing) {
      existing = createAccountSessionManager(ctx, opts);
      _managersByCtx.set(ctx, existing);
    }
    return existing;
  }
  return createAccountSessionManager(ctx, opts);
}
function resetAccountSessionManager(ctx) {
  if (ctx && (typeof ctx === "object" || typeof ctx === "function")) {
    const existing = _managersByCtx.get(ctx);
    if (existing) {
      existing.reset();
    }
    _managersByCtx.delete(ctx);
  }
}
async function loadPersistedAccountToken(ctx) {
  return getAccountSessionManager(ctx).getAccessToken();
}
const NEXUSMIND_MCP_API_URL = "https://api.nexusmind.digital/api/v1/mcp";
const NEXUSMIND_MCP_CACHE_PREFIX = "nm_mcp_v1:";
const NEXUSMIND_MCP_DAY_CACHE_PREFIX = "nm_mcp_day_v1:";
const MCP_SESSION_EXPIRED_MESSAGE = "Sessão expirada. Clique em Conectar conta";
const MCP_EMPTY_HEALTH_MESSAGE = "Sem medição de saúde ainda";
const MCP_DEFAULT_MAX_CONCURRENCY = 6;
const MCP_DEFAULT_USAGE_MAX_PAGES = 5;
const MCP_MAX_PAGE_SIZE = 100;
function getDefaultStorage$1() {
  try {
    if (typeof localStorage !== "undefined" && localStorage) {
      return localStorage;
    }
  } catch {
  }
  return null;
}
function readCache$1(storage, key) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && typeof parsed.fetched_at === "string" && "data" in parsed) {
      return parsed;
    }
  } catch {
  }
  return null;
}
function writeCache$1(storage, key, env) {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(env));
  } catch {
  }
}
function normalizeMcpErrorMessage(httpStatus, rawMessage) {
  const raw = String(rawMessage || "").trim();
  const lower = raw.toLowerCase();
  if (httpStatus === 401 || lower.includes("invalid token") || lower.includes("unauthorized") || lower.includes("token expired") || lower.includes("expired token") || lower.includes("missing token") || lower.includes("invalid_token")) {
    return MCP_SESSION_EXPIRED_MESSAGE;
  }
  if (httpStatus === 403) {
    return "Sem permissão para acessar este recurso na conta NexusMind.";
  }
  if (httpStatus && httpStatus >= 500) {
    return `Serviço NexusMind temporariamente indisponível (HTTP ${httpStatus}).`;
  }
  return raw || (httpStatus ? `Falha na consulta MCP (HTTP ${httpStatus}).` : "Falha ao consultar NexusMind via MCP.");
}
function isMcpUnauthorizedError(httpStatus, rawMessage) {
  if (httpStatus === 401) return true;
  const lower = String(rawMessage || "").toLowerCase();
  return lower.includes("invalid token") || lower.includes("unauthorized") || lower.includes("token expired") || lower.includes("expired token") || lower.includes("invalid_token");
}
function isMcpToolNotFoundError(httpStatus, rawMessage) {
  if (httpStatus === 404 || httpStatus === 501) return true;
  const lower = String(rawMessage || "").toLowerCase();
  return lower.includes("unknown tool") || lower.includes("tool not found") || lower.includes("method not found") || lower.includes("not found: user_get_model_catalog") || lower.includes("unrecognized tool") || lower.includes("unsupported tool");
}
function shouldUseMcp(token, explicitPreferMcp) {
  if (typeof explicitPreferMcp === "boolean") return explicitPreferMcp;
  return isMcpToken(token);
}
function parseMcpToolResponse(rawBody) {
  var _a, _b;
  const text = String(rawBody || "").trim();
  if (!text) {
    return { ok: false, message: "Resposta vazia do servidor MCP" };
  }
  let rpc = null;
  try {
    rpc = JSON.parse(text);
  } catch {
    const dataLines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).filter((l) => l.length > 0 && l !== "[DONE]");
    for (let i = dataLines.length - 1; i >= 0; i--) {
      try {
        rpc = JSON.parse(dataLines[i]);
        break;
      } catch {
      }
    }
  }
  if (!rpc || typeof rpc !== "object") {
    return { ok: false, message: "Resposta MCP fora do formato JSON-RPC esperado" };
  }
  if (rpc.error) {
    const errMsg = String(((_a = rpc.error) == null ? void 0 : _a.message) || "Erro JSON-RPC no servidor MCP");
    const errCode = Number((_b = rpc.error) == null ? void 0 : _b.code);
    const unauth = errCode === 401 || isMcpUnauthorizedError(null, errMsg);
    return {
      ok: false,
      message: unauth ? MCP_SESSION_EXPIRED_MESSAGE : errMsg,
      isUnauthorized: unauth
    };
  }
  const result = rpc.result ?? rpc;
  if (result && typeof result === "object" && result.isError) {
    const contentText = Array.isArray(result.content) ? result.content.map((c) => (c == null ? void 0 : c.text) || "").join(" ").trim() : "";
    const rawMsg = contentText || String(result.message || "Ferramenta MCP retornou erro");
    const unauth = isMcpUnauthorizedError(null, rawMsg);
    return {
      ok: false,
      message: unauth ? MCP_SESSION_EXPIRED_MESSAGE : rawMsg,
      isUnauthorized: unauth
    };
  }
  let payload = null;
  if (result && typeof result === "object" && result.structuredContent !== void 0) {
    payload = result.structuredContent;
  } else if (Array.isArray(result == null ? void 0 : result.content)) {
    const textBlock = result.content.find((c) => typeof (c == null ? void 0 : c.text) === "string" && c.text.trim().length > 0);
    if (textBlock) {
      try {
        payload = JSON.parse(textBlock.text);
      } catch {
        payload = textBlock.text;
      }
    }
  } else {
    payload = result;
  }
  if (payload && typeof payload === "object") {
    if ("code" in payload && typeof payload.code === "number" && payload.code !== 0) {
      const msg = String(payload.message || payload.error || `Erro código ${payload.code}`);
      const unauth = payload.code === 401 || isMcpUnauthorizedError(null, msg);
      return { ok: false, message: unauth ? MCP_SESSION_EXPIRED_MESSAGE : msg, isUnauthorized: unauth };
    }
    if ("result" in payload && payload.result && typeof payload.result === "object" && "data" in payload.result) {
      return { ok: true, data: payload.result.data };
    }
    if ("data" in payload && payload.data !== void 0 && ("code" in payload || "message" in payload || Object.keys(payload).length <= 3)) {
      return { ok: true, data: payload.data };
    }
  }
  return { ok: true, data: payload };
}
function enumerateDateRange(startDate, endDate) {
  const s = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(startDate || "").trim());
  const e = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(endDate || "").trim());
  if (!s || !e) return [];
  const startMs = Date.UTC(Number(s[1]), Number(s[2]) - 1, Number(s[3]));
  const endMs = Date.UTC(Number(e[1]), Number(e[2]) - 1, Number(e[3]));
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) return [];
  const out = [];
  const DAY_MS = 864e5;
  const maxDays = 366;
  for (let ms = startMs, count = 0; ms <= endMs && count < maxDays; ms += DAY_MS, count++) {
    const d = new Date(ms);
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(d.getUTCDate()).padStart(2, "0");
    out.push(`${yyyy}-${mm}-${dd}`);
  }
  return out;
}
function getTodayDateKey(nowMs = Date.now()) {
  const d = new Date(nowMs);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
async function runWithConcurrencyLimit(items, limit, worker) {
  const safeLimit = Math.max(1, Math.floor(limit || 1));
  const results = new Array(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(safeLimit, items.length) }, async () => {
    while (true) {
      const idx = cursor++;
      if (idx >= items.length) break;
      results[idx] = await worker(items[idx], idx);
    }
  });
  await Promise.all(runners);
  return results;
}
function toFiniteNumber$1(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}
function aggregateUsageLogsByModel(items) {
  const map = /* @__PURE__ */ new Map();
  for (const item of items || []) {
    const model = String((item == null ? void 0 : item.model) || "").trim() || "desconhecido";
    let bucket = map.get(model);
    if (!bucket) {
      bucket = {
        model,
        requests: 0,
        input_tokens: 0,
        output_tokens: 0,
        cache_creation_tokens: 0,
        cache_read_tokens: 0,
        total_tokens: 0,
        cost: 0,
        actual_cost: 0
      };
      map.set(model, bucket);
    }
    const input = toFiniteNumber$1(item == null ? void 0 : item.input_tokens);
    const output = toFiniteNumber$1(item == null ? void 0 : item.output_tokens);
    const cacheRead = toFiniteNumber$1(item == null ? void 0 : item.cache_read_tokens);
    const cacheCreate = toFiniteNumber$1(item == null ? void 0 : item.cache_creation_tokens);
    const total = toFiniteNumber$1(item == null ? void 0 : item.total_tokens, input + output + cacheRead + cacheCreate);
    const cost = toFiniteNumber$1((item == null ? void 0 : item.total_cost) ?? (item == null ? void 0 : item.cost));
    const actualCost = toFiniteNumber$1(item == null ? void 0 : item.actual_cost, cost);
    bucket.requests += 1;
    bucket.input_tokens += input;
    bucket.output_tokens += output;
    bucket.cache_creation_tokens += cacheCreate;
    bucket.cache_read_tokens += cacheRead;
    bucket.total_tokens += total;
    bucket.cost += cost;
    bucket.actual_cost += actualCost;
  }
  return Array.from(map.values()).sort((a, b) => {
    if (b.actual_cost !== a.actual_cost) return b.actual_cost - a.actual_cost;
    if (b.requests !== a.requests) return b.requests - a.requests;
    return a.model.localeCompare(b.model);
  });
}
function aggregateUsageLogsByGroup(items, groupNameById = {}) {
  var _a;
  const map = /* @__PURE__ */ new Map();
  for (const item of items || []) {
    const rawGid = item == null ? void 0 : item.group_id;
    const gid = typeof rawGid === "number" && Number.isFinite(rawGid) ? rawGid : null;
    const explicitName = String((item == null ? void 0 : item.group_name) || ((_a = item == null ? void 0 : item.group) == null ? void 0 : _a.name) || "").trim() || (gid !== null && groupNameById[gid] ? groupNameById[gid] : "") || String((item == null ? void 0 : item.platform) || "").trim();
    const label = explicitName || (gid !== null ? `Grupo #${gid}` : "Sem grupo");
    const key = gid !== null ? `id:${gid}` : `name:${label.toLowerCase()}`;
    let bucket = map.get(key);
    if (!bucket) {
      bucket = {
        group_id: gid,
        group_name: label,
        requests: 0,
        total_tokens: 0,
        cost: 0,
        actual_cost: 0
      };
      map.set(key, bucket);
    }
    const input = toFiniteNumber$1(item == null ? void 0 : item.input_tokens);
    const output = toFiniteNumber$1(item == null ? void 0 : item.output_tokens);
    const cacheRead = toFiniteNumber$1(item == null ? void 0 : item.cache_read_tokens);
    const cacheCreate = toFiniteNumber$1(item == null ? void 0 : item.cache_creation_tokens);
    const total = toFiniteNumber$1(item == null ? void 0 : item.total_tokens, input + output + cacheRead + cacheCreate);
    const cost = toFiniteNumber$1((item == null ? void 0 : item.total_cost) ?? (item == null ? void 0 : item.cost));
    const actualCost = toFiniteNumber$1(item == null ? void 0 : item.actual_cost, cost);
    bucket.requests += 1;
    bucket.total_tokens += total;
    bucket.cost += cost;
    bucket.actual_cost += actualCost;
  }
  return Array.from(map.values()).sort((a, b) => {
    if (b.actual_cost !== a.actual_cost) return b.actual_cost - a.actual_cost;
    if (b.requests !== a.requests) return b.requests - a.requests;
    return a.group_name.localeCompare(b.group_name);
  });
}
function aggregateUsageLogsByApiKey(items) {
  const out = {};
  for (const item of items || []) {
    const keyId = Number(item == null ? void 0 : item.api_key_id);
    if (!Number.isFinite(keyId) || keyId <= 0) continue;
    if (!out[keyId]) {
      out[keyId] = { requests: 0, tokens: 0, cost: 0, actual_cost: 0 };
    }
    const input = toFiniteNumber$1(item == null ? void 0 : item.input_tokens);
    const output = toFiniteNumber$1(item == null ? void 0 : item.output_tokens);
    const total = toFiniteNumber$1(item == null ? void 0 : item.total_tokens, input + output);
    const cost = toFiniteNumber$1((item == null ? void 0 : item.total_cost) ?? (item == null ? void 0 : item.cost));
    const actualCost = toFiniteNumber$1(item == null ? void 0 : item.actual_cost, cost);
    out[keyId].requests += 1;
    out[keyId].tokens += total;
    out[keyId].cost += cost;
    out[keyId].actual_cost += actualCost;
  }
  return out;
}
function formatTruncationNotice(sampleSize) {
  const n = Math.max(0, Math.floor(sampleSize));
  return `amostra das últimas ${n} requisições`;
}
function cleanQueryObject(raw) {
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v === void 0 || v === null || v === "") continue;
    out[k] = v;
  }
  return out;
}
function createNexusMindMcpClient(ctx, options) {
  const mcpUrl = (options.mcpUrl || NEXUSMIND_MCP_API_URL).replace(/\/+$/, "");
  const storage = options.storage !== void 0 ? options.storage : getDefaultStorage$1();
  const timeoutMs = options.timeoutMs ?? 15e3;
  const userAgent = options.userAgent ?? "BuzzDesktop/2.3";
  const nowFn = options.now ?? (() => Date.now());
  const sessionManager = options.sessionManager ?? getAccountSessionManager(ctx);
  let rpcCounter = 1;
  const resolveToken = async () => {
    var _a;
    const tok = await options.getToken();
    if (typeof tok === "string" && tok.trim().length > 0) {
      return tok.trim();
    }
    if ((_a = ctx == null ? void 0 : ctx.host) == null ? void 0 : _a.readFile) {
      const fromSession = await sessionManager.getAccessToken().catch(() => null);
      if (typeof fromSession === "string" && fromSession.trim().length > 0) {
        return fromSession.trim();
      }
    }
    return "";
  };
  async function callTool(toolName, args = {}, opts = {}) {
    var _a, _b;
    const route = `mcp:${toolName}`;
    const cacheKey = opts.cacheKey ? `${NEXUSMIND_MCP_CACHE_PREFIX}${opts.cacheKey}` : null;
    const cached = cacheKey && !opts.bypassCache ? readCache$1(storage, cacheKey) : null;
    const failOrStale = (httpStatus, rawMsg) => {
      const friendly = normalizeMcpErrorMessage(httpStatus, rawMsg);
      const unauthorized = isMcpUnauthorizedError(httpStatus, rawMsg);
      if (!unauthorized && cached) {
        return {
          status: "stale",
          data: cached.data,
          fetched_at: cached.fetched_at,
          source: "cache",
          route,
          error: { http_status: httpStatus, message: friendly }
        };
      }
      return {
        status: "error",
        data: null,
        fetched_at: null,
        source: "none",
        route,
        error: { http_status: unauthorized ? 401 : httpStatus, message: friendly }
      };
    };
    if (!((_a = ctx == null ? void 0 : ctx.host) == null ? void 0 : _a.request)) {
      return failOrStale(null, "ctx.host.request indisponível neste runtime");
    }
    const sendRpcRequest = async (bearerToken) => {
      const rpcId = rpcCounter++;
      return ctx.host.request({
        url: mcpUrl,
        method: "POST",
        headers: {
          Authorization: `Bearer ${bearerToken}`,
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          "User-Agent": userAgent
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: rpcId,
          method: "tools/call",
          params: {
            name: toolName,
            arguments: args
          }
        }),
        timeoutMs
      });
    };
    let token = await resolveToken();
    if (!token) {
      return failOrStale(401, MCP_SESSION_EXPIRED_MESSAGE);
    }
    try {
      let didRefreshRetry = false;
      let res = await sendRpcRequest(token);
      const isResUnauthorized = (r) => {
        if (r.status === 401) return true;
        if (r.status >= 200 && r.status < 300) {
          const p = parseMcpToolResponse(r.body);
          if (!p.ok && p.isUnauthorized) return true;
        }
        return false;
      };
      if (isResUnauthorized(res) && !didRefreshRetry) {
        didRefreshRetry = true;
        if (options.refreshToken) {
          const renewed = await options.refreshToken(token).catch(() => null);
          if (typeof renewed === "string" && renewed.trim().length > 0 && renewed.trim() !== token) {
            token = renewed.trim();
            res = await sendRpcRequest(token);
          } else {
            return failOrStale(401, MCP_SESSION_EXPIRED_MESSAGE);
          }
        } else {
          const refreshRes = await sessionManager.getAccessTokenResult({ force: true, failedToken: token }).catch(() => null);
          if (refreshRes == null ? void 0 : refreshRes.expired) {
            return failOrStale(401, MCP_SESSION_EXPIRED_MESSAGE);
          }
          if (refreshRes == null ? void 0 : refreshRes.transientError) {
            return failOrStale(
              refreshRes.httpStatus,
              refreshRes.error || "Falha temporária ao renovar sessão"
            );
          }
          if ((refreshRes == null ? void 0 : refreshRes.token) && refreshRes.token !== token) {
            token = refreshRes.token;
            res = await sendRpcRequest(token);
          } else {
            return failOrStale(401, MCP_SESSION_EXPIRED_MESSAGE);
          }
        }
      }
      if (res.status === 401) {
        return failOrStale(401, MCP_SESSION_EXPIRED_MESSAGE);
      }
      if (res.status < 200 || res.status >= 300) {
        let rawErr = `HTTP ${res.status}`;
        try {
          const parsedErr = res.body ? JSON.parse(res.body) : null;
          rawErr = ((_b = parsedErr == null ? void 0 : parsedErr.error) == null ? void 0 : _b.message) || (parsedErr == null ? void 0 : parsedErr.message) || (parsedErr == null ? void 0 : parsedErr.error) || rawErr;
        } catch {
        }
        return failOrStale(res.status, String(rawErr));
      }
      const parsed = parseMcpToolResponse(res.body);
      if (!parsed.ok) {
        return failOrStale(parsed.isUnauthorized ? 401 : res.status, parsed.message);
      }
      const finalData = opts.transform ? opts.transform(parsed.data) : parsed.data;
      const fetchedAt = new Date(nowFn()).toISOString();
      if (cacheKey) {
        writeCache$1(storage, cacheKey, { fetched_at: fetchedAt, data: finalData, route });
      }
      if (opts.isEmpty && opts.isEmpty(finalData)) {
        return {
          status: "empty",
          data: finalData,
          fetched_at: fetchedAt,
          source: "mcp",
          route
        };
      }
      return {
        status: "live",
        data: finalData,
        fetched_at: fetchedAt,
        source: "mcp",
        route
      };
    } catch (err) {
      return failOrStale(null, (err == null ? void 0 : err.message) ? String(err.message) : "Erro de rede ao consultar MCP");
    }
  }
  return {
    mcpUrl,
    callTool,
    /** 1. user_get_profile (saldo e dados da conta) */
    getProfile: async (opts) => {
      const profileRes = await callTool("user_get_profile", {}, {
        cacheKey: "user_profile",
        bypassCache: opts == null ? void 0 : opts.bypassCache,
        transform: (raw) => {
          const u = (raw == null ? void 0 : raw.user) && typeof raw.user === "object" ? raw.user : raw || {};
          return {
            id: typeof u.id === "number" ? u.id : void 0,
            username: u.username || u.name || void 0,
            email: u.email || void 0,
            balance: typeof u.balance === "number" ? u.balance : void 0,
            role: u.role || void 0,
            status: u.status || void 0,
            allowed_groups: Array.isArray(u.allowed_groups) ? u.allowed_groups : void 0,
            concurrency: typeof u.concurrency === "number" ? u.concurrency : void 0
          };
        }
      });
      if (profileRes.status === "live" && profileRes.data) {
        void sessionManager.saveAccountIdentity(profileRes.data).catch(() => {
        });
      }
      return profileRes;
    },
    /** 2. user_get_dashboard (totais de hoje e acumulados) */
    getDashboard: (opts) => callTool("user_get_dashboard", {}, {
      cacheKey: "user_dashboard",
      bypassCache: opts == null ? void 0 : opts.bypassCache,
      transform: (raw) => {
        const d = raw && typeof raw === "object" ? raw : {};
        return {
          total_api_keys: toFiniteNumber$1(d.total_api_keys),
          active_api_keys: toFiniteNumber$1(d.active_api_keys),
          total_requests: toFiniteNumber$1(d.total_requests),
          total_input_tokens: toFiniteNumber$1(d.total_input_tokens),
          total_output_tokens: toFiniteNumber$1(d.total_output_tokens),
          total_cache_creation_tokens: toFiniteNumber$1(d.total_cache_creation_tokens),
          total_cache_read_tokens: toFiniteNumber$1(d.total_cache_read_tokens),
          total_cache_tokens: toFiniteNumber$1(d.total_cache_tokens),
          total_tokens: toFiniteNumber$1(d.total_tokens),
          total_cost: toFiniteNumber$1(d.total_cost),
          total_actual_cost: toFiniteNumber$1(d.total_actual_cost, toFiniteNumber$1(d.total_cost)),
          today_requests: toFiniteNumber$1(d.today_requests),
          today_input_tokens: toFiniteNumber$1(d.today_input_tokens),
          today_output_tokens: toFiniteNumber$1(d.today_output_tokens),
          today_cache_creation_tokens: toFiniteNumber$1(d.today_cache_creation_tokens),
          today_cache_read_tokens: toFiniteNumber$1(d.today_cache_read_tokens),
          today_cache_tokens: toFiniteNumber$1(d.today_cache_tokens),
          today_tokens: toFiniteNumber$1(d.today_tokens),
          today_cost: toFiniteNumber$1(d.today_cost),
          today_actual_cost: toFiniteNumber$1(d.today_actual_cost, toFiniteNumber$1(d.today_cost)),
          average_duration_ms: toFiniteNumber$1(d.average_duration_ms),
          rpm: toFiniteNumber$1(d.rpm),
          tpm: toFiniteNumber$1(d.tpm)
        };
      }
    }),
    /** 3. user_get_usage_stats (totais agregados para um intervalo start_date..end_date) */
    getUsageStats: (params = {}, opts) => {
      const query = cleanQueryObject({
        api_key_id: params.api_key_id,
        group_id: params.group_id,
        model: params.model,
        start_date: params.start_date,
        end_date: params.end_date,
        timezone: params.timezone,
        period: params.period,
        stream: params.stream
      });
      const cacheSuffix = JSON.stringify(query);
      return callTool(
        "user_get_usage_stats",
        Object.keys(query).length > 0 ? { query } : {},
        {
          cacheKey: `usage_stats:${cacheSuffix}`,
          bypassCache: opts == null ? void 0 : opts.bypassCache,
          transform: (raw) => {
            const d = raw && typeof raw === "object" ? raw : {};
            const totalCost = toFiniteNumber$1(d.total_cost ?? d.cost);
            const totalActualCost = toFiniteNumber$1(d.total_actual_cost ?? d.actual_cost, totalCost);
            return {
              ...d,
              total_requests: toFiniteNumber$1(d.total_requests ?? d.requests),
              total_input_tokens: toFiniteNumber$1(d.total_input_tokens ?? d.input_tokens),
              total_output_tokens: toFiniteNumber$1(d.total_output_tokens ?? d.output_tokens),
              total_cache_tokens: toFiniteNumber$1(d.total_cache_tokens ?? d.cache_tokens),
              total_tokens: toFiniteNumber$1(d.total_tokens ?? d.tokens),
              total_cost: totalCost,
              total_actual_cost: totalActualCost,
              average_duration_ms: toFiniteNumber$1(d.average_duration_ms ?? d.avg_duration_ms)
            };
          },
          isEmpty: (d) => toFiniteNumber$1(d.total_requests) === 0 && toFiniteNumber$1(d.total_tokens) === 0 && toFiniteNumber$1(d.total_actual_cost) === 0
        }
      );
    },
    /** 4. user_list_usage (página única de logs de uso) */
    listUsage: (params = {}, opts) => {
      const safePageSize = Math.min(MCP_MAX_PAGE_SIZE, Math.max(1, Number(params.page_size || 100)));
      const query = cleanQueryObject({
        page: params.page ?? 1,
        page_size: safePageSize,
        api_key_id: params.api_key_id,
        group_id: params.group_id,
        model: params.model,
        start_date: params.start_date,
        end_date: params.end_date,
        timezone: params.timezone,
        period: params.period,
        stream: params.stream
      });
      return callTool(
        "user_list_usage",
        { query },
        {
          cacheKey: `usage_list:${JSON.stringify(query)}`,
          bypassCache: opts == null ? void 0 : opts.bypassCache,
          transform: (raw) => {
            const items = Array.isArray(raw) ? raw : Array.isArray(raw == null ? void 0 : raw.items) ? raw.items : Array.isArray(raw == null ? void 0 : raw.data) ? raw.data : [];
            const total = toFiniteNumber$1(raw == null ? void 0 : raw.total, items.length);
            const pageSizeNum = toFiniteNumber$1(raw == null ? void 0 : raw.page_size, safePageSize) || safePageSize;
            return {
              items,
              total,
              page: toFiniteNumber$1(raw == null ? void 0 : raw.page, Number(params.page || 1)),
              page_size: pageSizeNum,
              pages: (raw == null ? void 0 : raw.pages) !== void 0 ? toFiniteNumber$1(raw.pages) : Math.max(1, Math.ceil(total / pageSizeNum))
            };
          },
          isEmpty: (d) => !Array.isArray(d.items) || d.items.length === 0
        }
      );
    },
    /** 5. user_list_api_keys */
    listApiKeys: (params = {}, opts) => {
      const safePageSize = Math.min(MCP_MAX_PAGE_SIZE, Math.max(1, Number(params.page_size || 100)));
      const query = cleanQueryObject({
        page: params.page ?? 1,
        page_size: safePageSize,
        search: params.search,
        status: params.status,
        group_id: params.group_id
      });
      return callTool(
        "user_list_api_keys",
        { query },
        {
          cacheKey: `api_keys:${JSON.stringify(query)}`,
          bypassCache: opts == null ? void 0 : opts.bypassCache,
          transform: (raw) => {
            const items = Array.isArray(raw) ? raw : Array.isArray(raw == null ? void 0 : raw.items) ? raw.items : Array.isArray(raw == null ? void 0 : raw.keys) ? raw.keys : Array.isArray(raw == null ? void 0 : raw.data) ? raw.data : [];
            const total = toFiniteNumber$1(raw == null ? void 0 : raw.total, items.length);
            const pageSizeNum = toFiniteNumber$1(raw == null ? void 0 : raw.page_size, safePageSize) || safePageSize;
            return {
              items,
              total,
              page: toFiniteNumber$1(raw == null ? void 0 : raw.page, Number(params.page || 1)),
              page_size: pageSizeNum,
              pages: (raw == null ? void 0 : raw.pages) !== void 0 ? toFiniteNumber$1(raw.pages) : Math.max(1, Math.ceil(total / pageSizeNum))
            };
          },
          isEmpty: (d) => !Array.isArray(d.items) || d.items.length === 0
        }
      );
    },
    /** 6. user_list_groups */
    listGroups: (opts) => callTool("user_list_groups", {}, {
      cacheKey: "user_groups",
      bypassCache: opts == null ? void 0 : opts.bypassCache,
      transform: (raw) => {
        if (Array.isArray(raw)) return raw;
        if (Array.isArray(raw == null ? void 0 : raw.groups)) return raw.groups;
        if (Array.isArray(raw == null ? void 0 : raw.items)) return raw.items;
        if (Array.isArray(raw == null ? void 0 : raw.data)) return raw.data;
        return [];
      },
      isEmpty: (arr) => !Array.isArray(arr) || arr.length === 0
    }),
    /** 7. user_get_platform_quotas */
    getPlatformQuotas: (opts) => callTool("user_get_platform_quotas", {}, {
      cacheKey: "platform_quotas",
      bypassCache: opts == null ? void 0 : opts.bypassCache,
      transform: (raw) => {
        if (Array.isArray(raw)) return { platform_quotas: raw, quotas: raw };
        const obj = raw && typeof raw === "object" ? raw : {};
        const list = Array.isArray(obj.platform_quotas) ? obj.platform_quotas : Array.isArray(obj.quotas) ? obj.quotas : Array.isArray(obj.items) ? obj.items : [];
        return { ...obj, platform_quotas: list };
      }
    }),
    /** 8. user_get_model_catalog (T179/T181: catálogo vivo por chave/grupo com hash e if_none_match) */
    getModelCatalog: (params = {}, opts) => {
      const query = cleanQueryObject({
        if_none_match: params.if_none_match
      });
      return callTool(
        "user_get_model_catalog",
        Object.keys(query).length > 0 ? { query } : {},
        {
          // Não usar cache interno do callTool quando if_none_match é enviado (o service de catálogo gerencia o cache + hash)
          bypassCache: (opts == null ? void 0 : opts.bypassCache) ?? true
        }
      );
    },
    /**
     * Curva diária de 7 ou 30 dias usando `user_get_usage_stats` (1 chamada por dia),
     * concorrência máxima de 6 em paralelo e cache permanente em localStorage por dia fechado.
     */
    fetchDailyUsageCurve: async (params) => {
      const route = "mcp:user_get_usage_stats(daily_curve)";
      const days = enumerateDateRange(params.start_date, params.end_date);
      if (days.length === 0) {
        return {
          status: "empty",
          data: {
            trend: [],
            start_date: params.start_date,
            end_date: params.end_date,
            granularity: "day"
          },
          fetched_at: new Date(nowFn()).toISOString(),
          source: "mcp",
          route
        };
      }
      const todayKey = params.todayDateKey || getTodayDateKey(nowFn());
      const concurrency = Math.min(
        MCP_DEFAULT_MAX_CONCURRENCY,
        Math.max(1, Number(params.concurrency ?? MCP_DEFAULT_MAX_CONCURRENCY))
      );
      const scopeSuffix = [
        params.api_key_id ? `k${params.api_key_id}` : "",
        params.group_id ? `g${params.group_id}` : "",
        params.model ? `m${params.model}` : "",
        params.timezone ? `tz${params.timezone}` : ""
      ].filter(Boolean).join("|");
      let unauthorizedError = null;
      let anyLive = false;
      let anyCache = false;
      let anyError = null;
      let latestFetchedAt = null;
      const dayResults = await runWithConcurrencyLimit(days, concurrency, async (day) => {
        var _a, _b;
        const isClosedDay = day < todayKey;
        const dayCacheKey = `${NEXUSMIND_MCP_DAY_CACHE_PREFIX}${scopeSuffix ? `${scopeSuffix}:` : ""}${day}`;
        if (isClosedDay && !params.bypassCache) {
          const cachedDay = readCache$1(storage, dayCacheKey);
          if (cachedDay == null ? void 0 : cachedDay.data) {
            anyCache = true;
            if (!latestFetchedAt || cachedDay.fetched_at > latestFetchedAt) {
              latestFetchedAt = cachedDay.fetched_at;
            }
            return { ok: true, point: cachedDay.data };
          }
        }
        if (unauthorizedError) {
          return { ok: false, error: unauthorizedError };
        }
        const query = cleanQueryObject({
          start_date: day,
          end_date: day,
          timezone: params.timezone,
          api_key_id: params.api_key_id,
          group_id: params.group_id,
          model: params.model
        });
        const res = await callTool("user_get_usage_stats", { query }, {
          bypassCache: true
        });
        if (res.status === "error") {
          if (((_a = res.error) == null ? void 0 : _a.http_status) === 401) {
            unauthorizedError = res.error;
          } else if (!anyError && res.error) {
            anyError = res.error;
          }
          if (((_b = res.error) == null ? void 0 : _b.http_status) !== 401) {
            const staleDay = readCache$1(storage, dayCacheKey);
            if (staleDay == null ? void 0 : staleDay.data) {
              anyCache = true;
              return { ok: true, point: staleDay.data };
            }
          }
          return { ok: false, error: res.error || { http_status: null, message: "Erro ao consultar dia" } };
        }
        const stats = res.data || {};
        const point = {
          date: day,
          requests: toFiniteNumber$1(stats.total_requests),
          input_tokens: toFiniteNumber$1(stats.total_input_tokens),
          output_tokens: toFiniteNumber$1(stats.total_output_tokens),
          cache_creation_tokens: toFiniteNumber$1(stats.total_cache_creation_tokens),
          cache_read_tokens: toFiniteNumber$1(stats.total_cache_read_tokens, toFiniteNumber$1(stats.total_cache_tokens)),
          total_tokens: toFiniteNumber$1(stats.total_tokens),
          cost: toFiniteNumber$1(stats.total_cost),
          actual_cost: toFiniteNumber$1(stats.total_actual_cost, toFiniteNumber$1(stats.total_cost))
        };
        const fetchedAt2 = res.fetched_at || new Date(nowFn()).toISOString();
        anyLive = true;
        if (!latestFetchedAt || fetchedAt2 > latestFetchedAt) {
          latestFetchedAt = fetchedAt2;
        }
        writeCache$1(storage, dayCacheKey, {
          fetched_at: fetchedAt2,
          data: point,
          route
        });
        return { ok: true, point };
      });
      if (unauthorizedError) {
        return {
          status: "error",
          data: null,
          fetched_at: null,
          source: "none",
          route,
          error: unauthorizedError
        };
      }
      const points = [];
      let failedDays = 0;
      for (const r of dayResults) {
        if (r.ok) {
          points.push(r.point);
        } else {
          failedDays += 1;
        }
      }
      if (points.length === 0) {
        return {
          status: "error",
          data: null,
          fetched_at: null,
          source: "none",
          route,
          error: anyError || { http_status: null, message: "Não foi possível carregar a curva de uso via MCP." }
        };
      }
      const trendDto = {
        trend: points,
        start_date: params.start_date,
        end_date: params.end_date,
        granularity: "day"
      };
      const hasAnyValue = points.some((p) => p.requests > 0 || p.total_tokens > 0 || p.actual_cost > 0);
      const fetchedAt = latestFetchedAt || new Date(nowFn()).toISOString();
      if (failedDays > 0 && !anyLive) {
        return {
          status: "stale",
          data: trendDto,
          fetched_at: fetchedAt,
          source: "cache",
          route,
          error: anyError || void 0
        };
      }
      return {
        status: hasAnyValue ? "live" : "empty",
        data: trendDto,
        fetched_at: fetchedAt,
        source: anyLive ? "mcp" : anyCache ? "cache" : "mcp",
        route,
        ...anyError && failedDays > 0 ? { error: anyError } : {}
      };
    },
    /**
     * Pagina `user_list_usage` até `maxPages` páginas e agrega por modelo, grupo, chave e agente.
     * Quando truncado pelo limite de páginas, expõe `notice: "amostra das últimas N requisições"`.
     */
    fetchPaginatedUsageLogs: async (params = {}, groupNameById = {}) => {
      var _a, _b, _c, _d;
      const route = "mcp:user_list_usage(paginated)";
      const pageSize = Math.min(MCP_MAX_PAGE_SIZE, Math.max(1, Number(params.pageSize ?? MCP_MAX_PAGE_SIZE)));
      const maxPages = Math.max(1, Number(params.maxPages ?? MCP_DEFAULT_USAGE_MAX_PAGES));
      const allItems = [];
      let totalReported = 0;
      let pagesFetched = 0;
      let truncated = false;
      let latestFetchedAt = null;
      let anyCache = false;
      for (let page = 1; page <= maxPages; page++) {
        const res = await callTool(
          "user_list_usage",
          {
            query: cleanQueryObject({
              page,
              page_size: pageSize,
              start_date: params.start_date,
              end_date: params.end_date,
              timezone: params.timezone,
              period: params.period,
              api_key_id: params.api_key_id,
              group_id: params.group_id,
              model: params.model,
              stream: params.stream
            })
          },
          {
            cacheKey: `usage_list_p${page}_${pageSize}_${params.start_date || ""}_${params.end_date || ""}_${params.model || ""}_${params.api_key_id || ""}_${params.group_id || ""}`,
            bypassCache: params.bypassCache,
            transform: (raw) => {
              const items = Array.isArray(raw) ? raw : Array.isArray(raw == null ? void 0 : raw.items) ? raw.items : Array.isArray(raw == null ? void 0 : raw.data) ? raw.data : [];
              const total = toFiniteNumber$1(raw == null ? void 0 : raw.total, items.length);
              const pageSizeNum = toFiniteNumber$1(raw == null ? void 0 : raw.page_size, pageSize) || pageSize;
              return {
                items,
                total,
                page: toFiniteNumber$1(raw == null ? void 0 : raw.page, page),
                page_size: pageSizeNum,
                pages: (raw == null ? void 0 : raw.pages) !== void 0 ? toFiniteNumber$1(raw.pages) : Math.max(1, Math.ceil(total / pageSizeNum))
              };
            }
          }
        );
        if (res.status === "error") {
          if (page === 1 || ((_a = res.error) == null ? void 0 : _a.http_status) === 401) {
            return {
              status: "error",
              data: null,
              fetched_at: null,
              source: "none",
              route,
              error: res.error
            };
          }
          truncated = true;
          break;
        }
        if (res.status === "stale") anyCache = true;
        if (res.fetched_at) latestFetchedAt = res.fetched_at;
        const pageItems = Array.isArray((_b = res.data) == null ? void 0 : _b.items) ? res.data.items : [];
        allItems.push(...pageItems);
        pagesFetched = page;
        if (typeof ((_c = res.data) == null ? void 0 : _c.total) === "number" && res.data.total > totalReported) {
          totalReported = res.data.total;
        }
        const totalPagesKnown = typeof ((_d = res.data) == null ? void 0 : _d.pages) === "number" && res.data.pages > 0 ? res.data.pages : totalReported > 0 ? Math.ceil(totalReported / pageSize) : null;
        if (pageItems.length < pageSize) {
          break;
        }
        if (totalPagesKnown !== null && page >= totalPagesKnown) {
          break;
        }
        if (page === maxPages) {
          if (totalReported > allItems.length || totalPagesKnown !== null && totalPagesKnown > maxPages || pageItems.length === pageSize) {
            truncated = true;
          }
        }
      }
      const finalTotal = Math.max(totalReported, allItems.length);
      if (finalTotal > allItems.length) {
        truncated = true;
      }
      const result = {
        items: allItems,
        total: finalTotal,
        pagesFetched,
        maxPages,
        pageSize,
        truncated,
        sampleSize: allItems.length,
        notice: truncated && allItems.length > 0 ? formatTruncationNotice(allItems.length) : null,
        byModel: aggregateUsageLogsByModel(allItems),
        byGroup: aggregateUsageLogsByGroup(allItems, groupNameById),
        byApiKey: aggregateUsageLogsByApiKey(allItems),
        byAgent: aggregateUsageByAgent(allItems)
      };
      const fetchedAt = latestFetchedAt || new Date(nowFn()).toISOString();
      if (allItems.length === 0) {
        return {
          status: "empty",
          data: result,
          fetched_at: fetchedAt,
          source: anyCache ? "cache" : "mcp",
          route
        };
      }
      return {
        status: anyCache ? "stale" : "live",
        data: result,
        fetched_at: fetchedAt,
        source: anyCache ? "cache" : "mcp",
        route
      };
    }
  };
}
function formatLocalProviderLabel(rawProvider) {
  const clean = String(rawProvider || "").trim().toLowerCase();
  if (!clean) return "Roteador local";
  if (clean.includes("openai")) return "OpenAI";
  if (clean.includes("anthropic") || clean.includes("claude")) return "Claude";
  if (clean.includes("antigravity")) return "Antigravity";
  if (clean.includes("gemini")) return "Gemini";
  if (clean.includes("grok")) return "Grok";
  return rawProvider.replace(/^nexusmind_/, "");
}
function medianOf(nums) {
  if (nums.length === 0) return null;
  const sorted = [...nums].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}
async function loadLocalGroupHealth(ctx, opts = {}) {
  const nowFn = opts.now ?? (() => Date.now());
  const route = "local:router-telemetry";
  const buckets = /* @__PURE__ */ new Map();
  try {
    const metrics = await getRouterMetrics(ctx);
    const events = Array.isArray(metrics == null ? void 0 : metrics.recent_events) ? metrics.recent_events : [];
    for (const ev of events) {
      const providerKey = String(ev.provider || "nexusmind_router").trim() || "nexusmind_router";
      let b = buckets.get(providerKey);
      if (!b) {
        b = {
          id: providerKey,
          label: formatLocalProviderLabel(providerKey),
          ok: 0,
          total: 0,
          latencies: [],
          source: "local_router"
        };
        buckets.set(providerKey, b);
      }
      b.total += 1;
      if (Number(ev.status) >= 200 && Number(ev.status) < 300) {
        b.ok += 1;
      }
      const lat = Number(ev.latency_ms);
      if (Number.isFinite(lat) && lat > 0) {
        b.latencies.push(lat);
      }
    }
  } catch {
  }
  try {
    const bench = opts.qualityBench ?? loadSavedQualityBench();
    for (const entry of Object.values(bench || {})) {
      if (!entry || typeof entry !== "object") continue;
      const providerKey = String(entry.group || "quality_bench").trim() || "quality_bench";
      let b = buckets.get(providerKey);
      if (!b) {
        b = {
          id: providerKey,
          label: formatLocalProviderLabel(providerKey),
          ok: 0,
          total: 0,
          latencies: [],
          source: "quality_bench"
        };
        buckets.set(providerKey, b);
      }
      b.total += 1;
      if (entry.online && entry.toolCallOk !== false) {
        b.ok += 1;
      }
      if (typeof entry.latencyMs === "number" && Number.isFinite(entry.latencyMs) && entry.latencyMs > 0) {
        b.latencies.push(entry.latencyMs);
      }
    }
  } catch {
  }
  const samples = Array.from(buckets.values()).filter((b) => b.total > 0).map((b) => ({
    id: b.id,
    label: b.label,
    availabilityPct: Math.round(b.ok / b.total * 1e3) / 10,
    p50Ms: medianOf(b.latencies),
    requests: b.total,
    source: b.source
  })).sort((a, b) => b.requests - a.requests);
  const fetchedAt = new Date(nowFn()).toISOString();
  if (samples.length === 0) {
    return {
      status: "empty",
      data: [],
      fetched_at: fetchedAt,
      source: "none",
      route
    };
  }
  return {
    status: "live",
    data: samples,
    fetched_at: fetchedAt,
    source: "mcp",
    route
  };
}
const HOST_ICON_CANDIDATE_KEYS = [
  { brand: "claude", keys: ["ClaudeLogoArtwork", "ClaudeLogoIcon", "ClaudeIcon", "claude"] },
  { brand: "openai", keys: ["CodexLogoArtwork", "OpenAILogoArtwork", "OpenAILogoIcon", "openai", "codex"] },
  { brand: "grok", keys: ["GrokLogoIcon", "GrokLogoArtwork", "GrokIcon", "grok"] },
  { brand: "deepseek", keys: ["DeepSeekLogoIcon", "DeepSeekLogoArtwork", "DeepSeekIcon", "deepseek"] },
  { brand: "glm", keys: ["ZaiLogoIcon", "ZaiLogoArtwork", "ZaiIcon", "glm", "zai"] },
  { brand: "kimi", keys: ["KimiLogoIcon", "KimiLogoArtwork", "KimiIcon", "kimi"] },
  { brand: "goose", keys: ["GooseLogoIcon", "GooseLogoArtwork", "goose"] },
  { brand: "pi", keys: ["PiLogoIcon", "PiLogoArtwork", "pi"] },
  { brand: "hermes", keys: ["HermesLogoArtwork", "HermesLogoIcon", "hermes"] },
  { brand: "builderlab", keys: ["BuilderlabLogoIcon", "BuilderlabLogoArtwork", "builderlab"] }
];
let _loggedHostIconProbe = false;
function safeGet(obj, key) {
  if (!obj || typeof obj !== "object" && typeof obj !== "function") return void 0;
  try {
    return obj[key];
  } catch {
    return void 0;
  }
}
function detectHostBrandIcons(ctxOrUi) {
  var _a, _b;
  const registry = { foundNames: [] };
  if (!ctxOrUi || typeof ctxOrUi !== "object") return registry;
  const sources = [];
  try {
    const reflectedIcons = typeof ((_a = ctxOrUi.reflect) == null ? void 0 : _a.get) === "function" ? ctxOrUi.reflect.get("icons") : null;
    if (reflectedIcons && typeof reflectedIcons === "object") sources.push(reflectedIcons);
  } catch {
  }
  try {
    const reflectedUi = typeof ((_b = ctxOrUi.reflect) == null ? void 0 : _b.get) === "function" ? ctxOrUi.reflect.get("ui") : null;
    if (reflectedUi && typeof reflectedUi === "object") {
      sources.push(reflectedUi);
      const reflectedUiIcons = safeGet(reflectedUi, "icons");
      if (reflectedUiIcons && typeof reflectedUiIcons === "object") sources.push(reflectedUiIcons);
    }
  } catch {
  }
  const ui = safeGet(ctxOrUi, "ui");
  if (ui && typeof ui === "object") {
    sources.push(ui);
    const uiIcons = safeGet(ui, "icons");
    if (uiIcons && typeof uiIcons === "object") sources.push(uiIcons);
  }
  const icons = safeGet(ctxOrUi, "icons");
  if (icons && typeof icons === "object") sources.push(icons);
  if (!ui && !safeGet(ctxOrUi, "reflect") && !icons) {
    sources.push(ctxOrUi);
  }
  for (const { brand, keys } of HOST_ICON_CANDIDATE_KEYS) {
    for (const src of sources) {
      let matched = false;
      for (const k of keys) {
        const comp = safeGet(src, k);
        if (typeof comp === "function") {
          registry[brand] = comp;
          if (!registry.foundNames.includes(k)) registry.foundNames.push(k);
          matched = true;
          break;
        }
      }
      if (matched) break;
    }
  }
  if (!_loggedHostIconProbe && sources.length > 0) {
    _loggedHostIconProbe = true;
    try {
      console.info(
        "[NEXUSMIND] Probe de ícones do host:",
        registry.foundNames.length > 0 ? registry.foundNames.join(", ") : "nenhum logo exposto; usando artworks oficiais locais"
      );
    } catch {
    }
  }
  return registry;
}
function resolveBrandFromModelOrPlatform(input) {
  const model = String(input.model || "").trim().toLowerCase();
  const platform = String(input.platform || "").trim().toLowerCase();
  const groupId = String(input.groupId || "").trim().toLowerCase();
  const groupLabel = String(input.groupLabel || "").trim().toLowerCase();
  if (model) {
    if (model.includes("claude") || model.startsWith("anthropic/")) return "claude";
    if (model.startsWith("gpt-") || model.includes("/gpt-") || /^o[134]($|[-_])/.test(model) || model.includes("codex") || model.startsWith("openai/") || model.includes("chatgpt")) {
      return "openai";
    }
    if (model.includes("gemma")) return "google";
    if (model.includes("gemini") || model.includes("imagen")) return "gemini";
    if (model.startsWith("google/")) return "google";
    if (model.includes("antigravity")) return "antigravity";
    if (model.includes("grok") || model.startsWith("xai/") || model.startsWith("x-ai/")) {
      return "grok";
    }
    if (model.includes("nemotron") || model.startsWith("nvidia/") || model.includes("nvidia-")) {
      return "nvidia";
    }
    if (model.includes("deepseek")) return "deepseek";
    if (model.includes("glm") || model.includes("zhipu") || model.startsWith("zai/") || model.startsWith("z-ai/")) {
      return "glm";
    }
    if (model.includes("kimi") || model.includes("moonshot")) return "kimi";
    if (model.includes("qwen") || model.includes("qwq")) return "qwen";
    if (model.includes("minimax")) return "minimax";
    if (model.includes("mistral") || model.includes("mixtral") || model.includes("codestral") || model.includes("magistral") || model.includes("pixtral")) {
      return "mistral";
    }
    if (model.includes("llama") || model.startsWith("meta-llama/") || model.startsWith("meta/")) {
      return "llama";
    }
  }
  const hint = `${platform} ${groupId} ${groupLabel}`.trim();
  if (hint.includes("anthropic") || hint.includes("claude")) return "claude";
  if (hint.includes("openai") || hint.includes("codex")) return "openai";
  if (hint.includes("gemini") || hint.includes("google")) return "gemini";
  if (hint.includes("grok") || hint.includes("xai")) return "grok";
  if (hint.includes("deepseek")) return "deepseek";
  if (hint.includes("glm") || hint.includes("zai") || hint.includes("zhipu")) return "glm";
  if (hint.includes("kimi") || hint.includes("moonshot")) return "kimi";
  if (hint.includes("nvidia") || hint.includes("nemotron")) return "nvidia";
  if (hint.includes("minimax")) return "minimax";
  if (hint.includes("qwen")) return "qwen";
  if (hint.includes("mistral")) return "mistral";
  if (hint.includes("llama") || hint.includes("meta")) return "llama";
  if (hint.includes("antigravity")) return "antigravity";
  if (hint.includes("goose")) return "goose";
  if (hint === "pi" || hint.includes("pi-")) return "pi";
  return "unknown";
}
const BRAND_DISPLAY_NAMES = Object.freeze({
  claude: "Claude",
  openai: "OpenAI",
  gemini: "Gemini",
  google: "Google",
  grok: "Grok",
  deepseek: "DeepSeek",
  glm: "GLM",
  kimi: "Kimi",
  nvidia: "NVIDIA",
  minimax: "MiniMax",
  qwen: "Qwen",
  mistral: "Mistral",
  llama: "Meta",
  antigravity: "Antigravity",
  goose: "Goose",
  pi: "Pi",
  unknown: "Modelo"
});
const BRAND_MONOGRAM_CHAR = Object.freeze({
  claude: "C",
  openai: "O",
  gemini: "G",
  google: "G",
  grok: "X",
  deepseek: "D",
  glm: "Z",
  kimi: "K",
  nvidia: "N",
  minimax: "M",
  qwen: "Q",
  mistral: "M",
  llama: "M",
  antigravity: "A",
  goose: "G",
  pi: "P",
  unknown: "•"
});
const H = String.fromCharCode(35);
const CLAUDE_PNG_DATA_URI = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHgAAAB4CAYAAAA5ZDbSAAAACXBIWXMAABYlAAAWJQFJUiTwAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAOdEVYdFNvZnR3YXJlAEZpZ21hnrGWYwAALItJREFUeAHtXQd8VFXWv69M7zOZ9E5IIAGMRkGkGFBBUFBZsK0iNsDFgqKiawN7r7i6KLiK2BBdQUCqgaX3YkiAhPQyyfRMn1e+e18yIYSZTMkkAT///iLJzKv33Hv6OReAv/AX/sJfiBQY/ME7/O4POPgLEYMEfQt8Wl4e8eJ1eV9mx8gnNTu9LI/A6/ZW6ipsXvqozulc8+AP27bB43jwxwt6B2iisR3+vaCBgb4DRzTLO7PKjQZrhptm0MNgDPxQQOCAh+NArZaB8nrDu0PeXjEP9A6RuXu8O/6yPOv6fSULAECPQ8AfGlyg6CsCI7bLlD1z6wdCnHjY7oXUZdlzWDENWCpGIiKdFPtB2otfzQU9B6zthzn2xM2f9U/U3EcwjGflsYoXbv3PhtdBK6ejwAWIviAwN5g/3jnxkvGDEvfVGq0UDrCAogLySCYrXsXe9vn/xCuKi9EgMyC64FjxlzcNzb5l9KUHmw1Wid3rpRg44TRiIS7XKipFcz7KABcokftCgcELCwvxvxWk7qvVW+muiIsARx9vMNmIf1yW8A8QfeJyt/h7VpZ8+vWjTpyu0wsdXi8L70kSGIabnW7W0mxJL5k75VXQStwLTuHriwem37lEs7m80cziOEaEcoLd5WWG52YsbPsz2s/M3DsyY35lpQ4QBPc8HbkaZnS6qPTkmKcX/W1EHrgA0SczssHisBGQuqEej2EAt7tp+afTRlwDoqvZcu8/Mj/rEbfH65c7EJDDVDdbmDEZSctBz3CQHkWfEJhl6INh0JeD3uZgbsrN+hicMWGign9PvWKczeaSYF2MhZhH4qXN5t/BBYg+IfCRU7r1CqkQhAcWkylE/d8aPQQpPNEiMHNRYuyLBpuzS67AJwlQZ7XvBxcg+oLA2JFKwwExj6DD5LVYnc7Mjhs+8BMQRVaZGaOKgxpzlxNGIRGCfeXGI6Bv/QYRoS8IzK6orXU2trhKMDY8EkOqsrnxqvHzry5QgFYHRLdB4kAZ7Bh0I0bkrQYXoGerz9T+E6XVPwpFAhAeWLxObwVX94tHZku3vUt5eXl8IUFIgx0H3We25XvKrCA6wCL8LiL0lS8aX0xrX/5Bq3qmpLoRgzZnyM/hpGjmqtz0mTMLCuYuPnAAETlidp0toWU8HtG1HQ5V+MomUwOIDjhX6INQj2iwWJQkjnPPjuGs8JjLXlxc3OwEUXaL9hWBmRUrVmDfCsZPnpCXvK7JbEMvGhI3gQfhTaYWfHi2YvbiA2AR6AacTWZZcGWehf+RR0H3gcbau/PhG58eOiD1VdbhOnMHOIkAn2/mP/SRCkTZY9aXnhns9q/X/4a7PQcZLDzOZHS4mNsvy34ZtMrEiN/h6sE5WqvD3eUxYj4P7Kmq3wu6B45o9Qvu3JYTq3z1ZGUjdbrZAnw/FU1moNMZlcfmTUUKZFQ9Zn1JYLRqyaeLDl4Jnfs4w7Ahz1rkRrS4vPKvrh06HnRD8bF7nclsELGnhHrC8SZDdwjMEZf+4KFjbi81qrnFyfgTSTbo/x6QrJ390o1X9ANRRF/7Vul/FRXbio+dfkIiEaKXDplYJouNmXjlkMWgG6vY6/WkBmMeOAxb4kBSBiIDkrlUxcI791brDYM8FMsEcqggn/ypegP9xOghB0Db5AdRQF8TGBGHvOizdW8nqBVmmmHDUZgwEQ5SX580JmIf8YTc9FSD3dXlMXweQVUU7UFKVrgaLqdQNbx89xYhAy7zeGhk5XU53gT0zTebWhSH501dCqIkh8+H6Agncz4pOjYhJUbBmZwhnofVm2zslLxYn+MjbBPDZHen4l2MAJp9TVZ79YpWzTYcUcARt+nVe1cCLzXG4vKErETa3V46O1Z5M4gSzpvw18M/Fe32OpwH2SBepY5goIKbHqcatWD8cDWI4F2SVeJkpovpJCRwcLjRFK785bTlhmfvWkS7PVOsLg+NhfFsPAInDtYYloEoIVICB/Ii+TIjwgWXGvPh7vJr+sWrMTZkW5DFTzeY2BnD078CreeEde8khSyW7oLCfCEf6GuaNoHQgcaFOvr41FliCTHH4nJTIEyPm1YhAetP1n8OouT0iESQoxvTP9x9zZX95LLXD9QZjgl5eAOMuBgP1Bh3v/b7gT0gMluOWbB+l/GmQSmfy4XkfR4qNBpDJYlNlCmve7uwIObxogMmEIajwElRiq6+V/BJcMDBbAehgRuX/f+YPCYjXvNpdZOJIsNw4CDAic3KSJImNuw5BKKEcGcJd/zauycMvGZIenFlk5kRkwSOXAGQXQKNSgpcFF2imf95Hjhz7XAUJ2Ia/N+37z/ghBoljChiIc5+jOHzyKKMl7++CoSeDYm73rjPUWVsCegv7R+nZK/712bRurIyT5Brcpzro78VZs8ekVNS1mDywofngfDBYji2O/u1764AUUI4LJrLYX5oVFbMhPyM4hNQpWcYBrd5vMDuoYDTS4FaGBjXG1ty2I8eZL6cPGoQaCVuOC9KQ4WG2X20/G6lVISIG6Jiw4IktXTsgyMuTgz1ncYNiRMRJMEPfEXkUPHUQ+K6QfDnIKbl5ZEPjh1cUtpgpCMkLhOrlGJFpxs/BFFEOARmhycn8z+8bUJDcV0zxfOXbtOaGYkXV+uoW8bkHdk3d8qToDXVNRxWhY9cumE5DNE1hWE24RU6M/PYmNwfQCuLDvpeHqtIhnfh5YDOCFDWbD4MgoOzdb+aNaa6uEpH8XE8kigXC7kV5mXA7pnfF30HohQpQwhLyRqcrtB6nB6Ch+FdEoyH4yRUfrz9YhRv6F65Zzdolced850CgSPQ+5sOj8mMVYVjNoFktXzE3ML89FCOHZuboEXcJxAUAh7YXa3fDLoGpzHXv3bP+oZGQxwvZJFyNmiWpdO1cmfsM0uGt10zagGHsAh8cntxvcdDuUM5lsAAr7nFwbTYHEM978xyPnnNxXGgldWFNAj/XLfnuN7lKAIh6wksXtFkYp4YOWglaJ0UXb6bzmzJxLtwYwmgi9Kut2zt4v7oc6p43q2zhR56nLdVHQ9b84XEpXLi1OQrqw+kgR5IzQ2LwEXw5m6a1ofxFjhks1iZzkS+et3wuj0P3HgjaJ2dwWQU56p7/re9k7OSNRi0jUOb0XD6KGSCS5ZMG5MT7NBrB6bl6G3OgN9LSRKsbXKfAv7lL6dUfXXLuEGZ8bJPGu3OiAIE8CWpZJWM3FlWc82CogN60AMVFGE/VKPJfpINc6Ii5/qJOj2Vk6r+ufLZv0M9ql0ud3UheumOEy2Hy5veFKOkqJDA4rUGGzPl0vSgq1hvd+WQXaxgG+3V7zhxoiXA18SCwkL8jsv7HatostBEmOZQKzBGyidJndX58ahP1iBbOwylMnSETeDDjYbNaokQtJURhQwSx0g4OWgSB1Mdb9xXDbVOPMgzcH7qgvd/fCopQeNimdBWMTQzAI8l8t65fuRFXR03Nish2xnQ1sagRWA9HuBLTql6cmJ2xYkGA03gkcldZFqqNcri/q9982DbNXuk/ilcApN3LN/yCk/IK0EmGwgTcMEQduh0h7Zn4vczr3Qvv2vcJaBrU4qTR5t3FM9Uy8WhzXCoydcYW5j7RuT8BLpYxU4PnRToclIBCQ7V+FWwWt2QL9z1S5PVloyHm/vbBi/N0jmpWlYy92NkSqL36rGiunAJjAacp3zys9zs9LgWAi5HNtyZBwkAb0qU1jbTN+al7S9/6vYXQNemFD7umy3LpCKhiQnRbILDjsGVlfnGjcOHggBUTFZLNYFy/hRQwTrSaEB50GdVOcAfquyJW2fw+dhkl5em/RXMBQPNAm92Sgzx2Zq9uaAXKhcj8UVzxMAe+FAhEPB/TtLICZplwtb8CGgvVhkslERILGh67V6Uc+xTVDo/E2c2/bijdHKCSkpwvC04sBpDCzNrWO6PwE+8OCsrS0B2kWwn4BHAYnOVgDOTg1Oqvpw4NDs5Rf2FzuL0YpHZqky8Qsw7cLp25sy1e0+CXsjSjDTYgIhBpjz/5ZQVB8tHDEyOR6uPCVcuo7IQi8vLWCz2i5n3H2CW3DJmMAgQ7J7+c9F2L8uUMiEOSusqBilvXX95Ieh0zkgVpcK6WH1eFtgWHziJtFrfCubKXadfP6z0dLWeRiYgCB8sTmC4G+C/D/9g1Weg9R17vBSmO+FCbsXd892W3djDH2FyqfBgjEyII7surKvAgUalmqV1Bub2ywccPvn0LW+0Xbujls3J0iW/l43PjFXgbGgDg9XCVXzvyNxvQadVzOPx4pkucrKhDK/wPR1oU4AMr886XFrZ6CtQCxtwctJZWrU54ZklY0EvlqJ2Nx7MtP0QCc99eVlNk/Xh7AQNiQq3QZhA2mhFg4GSCwRPWt6ZecKflv3Upu3V5c2WDXAFhaTcIPcfH8PjX5s0FA1qO0XlLjbOG+ASPBhBqqtp+l+He3tL5t+y0OO0XwQfMSKWSjEMlZceR876ZVN/0Mt1xtEK+CM5SeZ/+NNHr/+8P7V/nMoNA9e+z0MGsidR9kNtoznrB6hlb50zZRQ4o2VzE+mTo5XTMhKR8yOkayNZTP/jisHfgA6reFheRoLZ5vB7ggKa3AdbPO2FZounFeZnxKufN7lgRAWwkYwXnaxRkL8fqrhhcdHJHnFmdIVoZnRwLPvZbfvqeY/9WyoQkb/FKKREJCwb2sx4aa2ezk9WbK18djoijk/LZj5at8d6tKTmI1GIzg8oiwnIHeJemXhpe+mp0elOJgNYOBKxEJTpmpHShy1YsADcXzjoUFk9lLsgEmcGAHwCJ6wuz69jP1uzCvSQM6MrRL2YGrS5IpOeWzahsrx+8sD0BJLBsLAVMFQc3mB2UBigbnO8M6thRn4+0nrR4AgeK1n9WGqckmJCFAVIo549YsjStvMRy0wMxOVJkqAZr6QOHfuUqPZ4aVUzw4ssQsSx5sRYtTFlwVeTQJSDCKGip3Ky0IojCpasW73w902CBAHvoFopCVsBQ60UoL0JqhrN2iV3DTftmTkJ+bLdRUWA3nSs5mG1SBBSqi1crLhCLEieVpDJZXCMH5CcCFeV32MbzC0nFh844NW/evdvjdCdGaEvA0AfPDUgOZacvXL9ANCH/T16MumOy5FasKKYVi5cdtnJ8tobB6ZoSQxEspqhY6TeQOVkxP5c//KMdfAj9prFqz7RSMQGKjS7GJgsdjAyLXEy+t3poeIDRZLsTk+KbuH0GofDM97l9jKRODOQ8ydeKSWPlFRP/eJ/Zc2gD9sw9Va9K+exmQb/ff/FGTukfGJYPVR+8DD9uEixEpA4EauSGues2Zg0UBw76P4r8vbBsGRIp4todkfq2z+M2j/3b+UKIS8zkKmECs5gBCviTgI8qB5ICGx93IvLrwV93GertwuauZdddc+ECZPyM9eeqtOjUQyrMgEdjAIPqSo5DQP2boPDISKCJCD4Ts2IV9H8Rz/l2d6e2VjXbIkDPQAvlLsDk+McxCOLkDjo89ZLfVGxzhF5ASTqzJfu2iomyJH1ppaIozLhQAhXVo3Z8X6cTHQvdGvLQJQBwy9UhlZBvrVmT/KzW47oQO8RN2CiYV+2JGhdzfdNGDtpcL/NZQ16AFlmyBUAkQCyC0rIJ0ho0rIYhkX93XHowxa6PZ+nvPXj/SD07M5gCHidR3OT1XKZWrxwz9Fa0DpubOdj+5LACL6cK7b25Ts3S3D+2AYjXM1Ez6/maIOCLCE3NRbHHlqExjSqcveenByZMpHMjBXKhg5NjxmeGaMYqhDw0qVioQR6DUGtwbLlzd/3z1y8s6wctPnNfef2NYF94AZk4z2TRl5dkL7tVHUzBpXjHl3NUQYbIxFh207VTb9p2cZwyk7OWp2FhenCRLMoZVhqTEGaWnxlboLmchh96ifmkzK32wsc0JkGPX2I0wH2jILIIIsgRavEbSxzaOqvG64oKqpsT/U9XwiM4CMmU/fy9M1Sgj+2zmjtFdncXUD7nklLUDZKHl2cBEJcvXcOGSJJiAWDB8eqx1+SEjs8RizKV4kFMVCFJ8x2J3BC+99NUVxBQUhEgs4ktUSIf7v/1OyHf9nx7/aPwfkHboB+m3ndmPGD0reU1RsYhpuL7Pm6mpnEGDn+8dYj+U/9uvcP0CZyOh5QUFDAG8ia00ZnpY0ZHCe7vl+scrhGLNI6vBQw21qJyeXHsN0T2ci0oxnsx7y3v2+vTjwfCYzQng9dv3DGdjGfuKLB1ELhWGT+4J4E9DUDt5f9fsBb393q+2zOVQM0iXzp0MGJ2klDU7SFKqkwE2NYgdHuAjbIZqELs0cGPkktB+9tPJD73KaDpeA8ZNH+wK3m1TPGTbr+kv6roDeLwVtn+XmzmlHUrMLUsvpkk+X30f3ib8rUKi8mcVyKen8gd6iHpnslvIBi5HEKSbXqn0szQAfZ7o/A0VLvo4VWu7mwkHzkqvQ9UKO4RGexU8T5spqh7EM9Q2QCHjA7Q6oJiCo4dxukWFyMAmzfe3LG9T8Ufdnx+84E5jwvc0cNTDhYbyGzSJk59bbb7DBs1tddVn2bd9A7H7rxtuFZSd+U1jUzqH9GJL7iCxmt/lMMyOGE0shESI45T+vNB0p15jVTWrvTBzSTuLYDR56Y+vag5Lh5LNXqhHG4KbeTouwCHm6rN9mtdRaHHvqDG2U8YeOqkvJaAUnqYkTihh3Fp00mMc8iIoU20tlsO85L9hyAURkQXXATEGmg790xbD/jdA8w2N1ePLIcqQsGKEFfBOPUMUIeoDFgr9K37NlV3bByv65pjXb0LTUdFuBZxEU4awWb3n9gv83QUmDzePy22Uf2li98xkBFASXAo74xNDRZ5VIRHP22+UUzoIWm4TWAg88n7X/U6VsgGzPyCEyvMzv0hxoNeomApxfhvObqFltzcYPRKCZ4VrFM1ryqrMFSW1uLOqMEEhNn9ld4bNrLiUrJM3q780KymbsG1tqbSyUTA+hkZ/UtzuaTxpa9J0/VrtzTYlu/+H8lDeeeEVikthMYRXr+8/r9nhqzlYFehqjJN67arINXkIRKiRi69JDpg/QlEfxdIuSjDThaNQX4IyAJR5XeahTwSN3BuqYqu5s6bXI6yw/Um06lK8S1q4816DUikQ3V7h59YtoGCUleQzF9LUXCAxdhgeMi4ZNcHjYfjoOHZvU1+paDB6saN5ZWNm/c49KXbTiqs7edEtF2P2et4Irnbl8JI7VT3BQdcagsWmgL2QFIZG5pQrEAZHAgECFFJA8pFhTACVCtN5FtlX3n9QrmEsugzgCdGUAB2S1Fec2lOuuhww36jX80GrZUNdHFK4qLbR1OiYqye44Mdr73QFNFg1FDYH8SltdHQAQVwkmphqJLClmuzeHWHdMZN+6oal55Ul+zbcmuWiPoBXRepcSTk0eIX7/mEmutzsB5WP5CcPiWmQRymxi5CNrGPMpoc5zeV9u8Znd148+VDdTBZUePdovVRgrM39/vTh7er79W+UhunHJskkqW7qFQUSAgeXxowre50xALbYHGPIyitGo9GJdkBp3h3rNkLgKDmrQw55Np3W2gt8GVAj5QycVI43ToDJbiXXWm/+6ravi1uMF1oq23B0KvErQz/MnZzqo2VlhYSFRWVpI3JyXxaqh6MesWiIxuu/Tq/kkKEgNqL8Wo3TSt0YqlysvTYuU2j0sOLyCHbyP3UqwsUS6UJKsVIopihAxghFDP5kOC86ECjsMoDLwf/I0FqGUG1vnpaIoGDshJOk4aBmrpRuhUQBq920vTqGoR9CKQ9wpO5J/XnKx7/bi57tQ326tNnQ45b5xFfalIcYVmMwsKsJMyA5FilBM1uJUnc/DJFp6HFBFeEmrPvCyZkj8kUSmwehiBh6FlMFgfK+MLtVdmxWrdFIvnaBVPQ6WwV/UFOEFZimVOGe3eJi9Du1RSQe2akpoqFY9foaeclfsqm3VaucAqwPjOdbUtzmDXmzFjhqennEnnuy86KFzvzGqpajIHbcvfE0BiisC4FFmggho+EkUoLUiMfm9r2QF90dDVhgVezRwFMC+PIGwnG40OeEmDWEg2/+9UfZ2HYRukQkHt6Yqm+jKa1mlIQt9obrEc0dns6oED3UVFRb7mNnSXl7/AwL3QDBgcf+TSoSs1QnLin0UZ9GURIfNQwudMQSiOWCCVCoEQiiMk+HnwXxbHWB6PZE83GjdkvfbdBNAhln7ONcGFg/aco/X3TXzimrzUN043mwE02VGzz/MujNgLYPjQa5QWq2R/31NaeNU3W7bBz1Bjt7My+i8EAre7Jr+4efTE24cN/N5gcUgtLjeNY72f7dEWvWH6aZW43UUBg90BPDTTZwNJ0wydEKsiaID9GvPkv30lMu3ZnOdzOowveY15aUJB5uqZkw/318r/UWuw4ZziDEN0oA+A3IsCnDSqn/tColEJfhOzpDVdI49JUUvVPOhsh1p9r25wCC0J3O70MCTL5Nw3PBt8vP347+AMtztvV3Br2LIwX/ng8IErU7SKsad1Ji65LEh4kCFgDJFGggtgPfJuaNRk0HdOuL174l//7nLf5xOysgQjMmSDL89MvTldJZycFqPM8lAMYYQrHJl53U3HCQZUiJcepyZX/O9w7vSfd58AbfL4fCMwt2KhyYBNNB/68JLM5Dmn6wxcDiEI4mtGhW3QKUOWN5k3iXnkCBRhAz0F6LfB+VD+xcfs4z/4IWr00rFykKMkysMaI/PmXJysvWlkpvZGjUiaxyNxgcnmBFa3t2NWZNSAqhmz0+Mo3pxF7e9+vhC4XQvccO/1912dn/ZJjc5EOqELDQsuZzl7JDtJi32/v/TGLcWmtR/fWuA5rbeAHgWGMahqMSVOfVg4918Xg3PLVDo7O7B7h+f2K0jQTBiVFT81LUaez8cIuR06bExOD6CjFA1Ty0Q67bP/ie/4EH2JdgXqzQmXj5h77aWrTSaLymh3h1SYhlpFJMilpBfQ257cuHX8FygfeNEcqriqCdX09rxmDYmM2vWnximPCR/9dAjouhbJN9btRL9v2JDkdI1ozJjM+KkDk2KukPHJGIvdBUxuD2Co8AgOGQIjFfNxKJz2pi1cNqzzTXsbPgWKemHCsOTHx+T/hrF0XqXeSkM7DwfBnosFNElgOJTN1K+Hqq+dsmzdFvSx7c1ZNTV6UyLuTwGDPJEkCIziem1FMc0HrWRI5OQ4VYno0U9Q76twCs7OWuXTsrK0V2ZrhxUkKm9NS40tjJeIkixwdZsdrtbkvTM+7XagiksYUyYStQrXgT9qnxr62SrUb5obWwD6hsDcAEAXpfjp6wZ8nSSX3HRKZ2RJnGRDGXjoNaLTYhVEo9W++qlS700rVqzgPra+PnOr3toy2osI2EkRQ328EhQSYlelbnVenAo1MQNRRSuRsSStvEE8rz35/Zz86GBX6Xz8iJwY2Q1Zmfl5SeqpeVrNxBSVLNPhpXCjwwmgy5YRQqGeEqP0FJVXPbtNc+k7be7OszxbvUng9pfeO++GhQVpyc+XQwUKUQMLJVgPZypB4kR6nNL1+baSUbNXFqE+Gqgdv7vsmds/gorVgy1O9zmB/7ZibGJdcdUYKNITr85OXm5ze0APgCuFzclI8iz87qBqQVGR7yaRCtdzolBIcZuoAgNyY9WTRvSLvbtCb//u97j8F/wRtuNFehrtcnbdnVdPGXtJ/691eqvI4fWGokAhsNCvy6TEqwmLybU86eUv7wCtRETXpI/cP/Fvqf2Tfmw0WPzlkbECxMtx7OfUl5ZP0b10V5XF5kphe/C9obJED0yLI+atKkp9d8MfNcBPIlw3cI4cB0G4RU87C1CWCLto0oiB1jfurbskO3nl6UYDz0lRIBTiIttOzONh6Ula+09b9uW2EdfXIQ5D8nvwRVk/NjRbvP6SBCmWpZM0chMi7vQBSZoYsTC18yhAmeyJl4mRAyNcluoXqEUjVPKot64rrN46e/LFbc8aLYfSOeWhIMimXT1FYF8es7f8hb8vu2d07h/QAxVvtrsYPLR2RCyStf3iNaTJ5VwkmvsvxfQ1B0+0XdMXQYEKWsHJ41WNFOFnEwy4kqgBSVry0ZV7UEdXoE3SZrYFJc5avfEyEX/xgRODxQKeMZQ9ItBIwklhT1JI0ATyq0xBRZEsrdNRl2cnHtww6/qJoK2PGOgD9ASBuc43L00amsa8O9uKUeCO6mYrzeV4hZCkDp0aqEgby0pQmz8rKk4d8vbKh8CZVevrY0kbF9y5o6zRJESD6ecyjFYpI4tLKu5etONQPfogTS7Od/jprCOXCMHnx09W7TpccX2iJvjWeijxgKGZJbct+k2Sm5nAcg1lsHObypAYTqLtda7IiFvT+PyMR0Bbp17Qy4gmgdtNn+NP3PzG/DEFp4/XG8VeClXTh8Si0KplstCqdXhf5D/2acycX7bVgTOr1ncPeP1b59AEcQU6IcCDYAyJ7xzy6dr/gLaVkyqXD3VQ5y44GKmlrpSmuab+sn0PTVG7aW6D0MCAlGRykjQPDxuk1mCzP+DHa+WVIm7vqHMnBokDXo3R7uXxwPuVz96JdkpFhQC9SuRoEZhbtR9OuFjten9Og0zEe/K0zkDxWiv1gyo0yM2oFAmw1Fhl7fO/HozPf2fFC+DsVesD9q/JI3L6J6sWNbU4/O6TAOPrdP9kLR03//MRoINNenGKNt+feWR1ehyLWyswyDeLjl6bkxKH0V3tEQG50CnoF39q/KiD6E/F44v7sRi7QSMRoP3az5lBKHTbZHNQUj5+f8Mr01Hr/nC3GeoWuktgRDxuELfPmTR39rVXNJ2ua451wPgZFoqsbS3jZ3JSYsiTeutc6ROL017dvEcPzl61PnDs84Gr84+X1uhpf9vGIc9WWqKa+HLDoXzQwdhHEPOJNH8zzerx+PKp6Dc2HbDsLK1+V4qy0LsAvDdeZ7bGlD5+81vo77SXvhlPseTCZIWE9CeXkd6ht7kYl4O+yvrWzCPgTDfdHkd3CMyZPwsKCviWN2aeyo5Vv1de14wUnpBkLVq1GoUES5OJy19cu0ExatF/PwBnnPad2R33efMr9x46VW/AUP/Hcy4IJ4tGJCRP1xpembF6RzHo0Mw7Lw/w5WKB5pxToOyQYlhz+xXgfUZ9vGpecrzaRQfZI8Lp8VKZSerHP75hdAr8k5/wwtIFh+oN1w5I0ZKolVLn41HVD/RGMXpTy2Djm/dXgV4icrcI/MbkEfEv3DfCXm+wZJocbibEAm2O7Q5I1pLbyuvuEj/7RfbCdWWokxknX4H/Z6TqHpvyAgwD5rMBwjCQWCwh4JcOfnfFs+DsZtvsCFVevL9JhxLTt59uqOnwEbo/9v2+kqnxSkmX3eURhyqrN9L3XTnoKGjNohCMXvTL+jfXHMjIy4gnoXZwrtkFnwF62liD2ZbMLprj20izR2Py3SEw8+jV+YeLKxopnKuCCG3VxsrFuFohOTz7y92SKUvXo4YlPjkZaH8i9oe7xhWoUuIWmALIXbhi6JwEFb5ofRnqGH8Wa0boJ1X3d7rPrd1F7l2pRFTR+Z63fblpDU3gp5kgQVzUP6TJaFGWPH0rYtXoBvjTv+2uvvnjLYIUjdSMt/ZLPJsboQboNIOXVDXL2I8eck2YkEWC0HeFCxvdksFms53PC2HVcjVlcIUNTNUS20423KD959ICqNj4bJauHPME9FmT0y7L2X+6Tk/74xBIsUmPVROb/qgcDt2D/tg7EAq9BS7vudaPQkiCow2minMvCfAf1h4tTE/UoF1HumTVNq+X6hejevyDaSNTfa+7oriYkc5fopFLRQflQj7ub+MSNDlKqnXE2uvGO2EY0bfNbdTN1ogviPyiSgFfEuw45HBIUctxCQ/fNuuL3YIbvvxtNTizyrpaIdz+RB9Nv6ISDgTFI/y29GWlPB7Z3GL99zWfr0N7JPpNOB+emjAG9cY45wY8EtRbWqr83XzOtn01uuqmr2Fgv0sWihSoU40G5oHhQ5BWzXR4N17cM18UYHzyB8i1CLTbSudzW4ncTH8+dZTh2xsL00CYbR1DQcQXu0poE/JipSTFBNhxBQUH4KqFGjLzw6FTY1Je+qYQrlrf4AcL53D7E+leu/+/dTp9IsGV8p8LZM6oY6SVGS9+Oxuc6Qp/DgbA4Lq/gDpyXMVKpDV+TuEcKunvrrwzK1blRKYX6OphoWLZaLZoyh6/5U1wZvcYzuaNf+aLW8p1lvmpsQqePw0btaI43miipl2VW/HDjIm+LXmjRuSIL/TmjhMtv/y69/KBKbHtREYlHdC5DxKVUpCeoCZ4fGLVS8Y40d3fFW0Doa1aBE7Z2v/IDbeTtPcGL9Ss/ClIFAwBonvPXroTDQo3IfxdbFpenlQiFsb7+04mFIC1J6v0wD84Qi3bVzw6LUZBsEE8XA43RSUlqp74bEJhcoePOZv3sg9/erOmUndtdrzKr4aNdoUrrW6mplycfvT7u8aNBlH0X3dnpuA3rty+593N+/P6x8dQMDR5rNro/OFArf65J9fuvOm1Tfv6pb24/EYYyvJl+IW0xwL6ee26kZkXZSYub7Q6ucbinQ9CMi1ZpSBXHym/atnRo44uro31jyOyHQG2kUVlc3JC2mVuz/RlRfv1DvtqfpDO4Cg3u6zBwNx9TR6yc30uVQTOdz4QatgfbS7ul5cSjwIbrS7ODkAZKKW1zdRNQ9K3Hpt3+xQQJf91dzW3QBn1kVbUcTFN9oN/0CW1ejZAlzsWBroxHsusSHzl25tBkNKNZbePnX9VVuLrLe5ziZwqFXveeO4L0YKuVydnctEfzXGVVDdhwVKBhHwSeB3Um1nvfD8fnB0qbB8r/av37GYpehh0fpzTXwTJ6iSNlAfDmg/AKNinoK1uG0SIaG2r0xlsp39DAbc/keXN+4tP1hmwQC0MkdyNU0ub2ogbdFPHixLU19o9/tUEC8tYFwSP1XInf7WjeFy6WkEGY9VOD0WlJCufbHOAdER7sCTmn0svb7DYHsuIU/I6b3OANt1qMNo8crHwE7SdD+ima/N8qeLnNmis+ucdn9ptzlyA+S/Wgk4CKgc6SOat2erLfQo6s1O1ikF0AHMW6gwmECKgHlFkY8FWFjBBWfWpehMz88o8n1bdmTicB2vIOyvf+3TrHwMGJsbgrcVpWMfWR/x6cwuVpJY//9Pd4+8G3eg7fT4QmMvM2Hj/DVer5cJZFrfX7/5ESO6maOTktpK6mz7eXGoAwWU6dnVBpkIu4Mf4owhqBrO3qkkHQgNHqIeW7xo3ICmODba5CEocrDdZYsrmte/i1vl9uM/mrtpxCpv7L0KpkBxQinh4xw3F0DY+DcYWkKWR3wW6gfOBwMS8wuyYsYNTN9YYrF48ADvikQRhdrnXj/nkv/8Foe0/xF6mkQ5ocfrPv0IeT7VQUAFCBwUdGN41h8tuSlBIg+472Mqq1U9+cv3YpACHtO8ap/3nksuaHd6nMmJUZMfJg9yyOQnqoYWFhRcsi+bclG9PGlNVWqPzm5mBgOzHDLWkJW3BsmtBGPsP5cZoxtkCtBdEnXrKjJZKEB7w65f+tsrLMgeDNYxv9VUbmHvH5CBftT9W7QOnLQ9687s3lu4syR2YGtuWdMCxbMbq9ta01QFHhL4kMEfcxldm7CrXW0Wk/8wMbpOLAWmx5Ftbj4e9/9DghJhxgXb5FvAJUN4YNoE5YsxZs2lk/yQNTgVh1cgB0mC2qMuf/vtrwD+r9oH7bs7P205gDy7ClSrpkYxYJZ7TP4l4ZuUR3ybSEaGvCMxFiI7Pn/osSYHL6QAdWuCn3n5aBfnjnlPXzF+1A6XehJXQnKqS5AUqCaFhpCFNrQiHRftArdhV69pRWntdokoSVKt2QFadFCN9yo9W3RntLDvuqSWXPLBya/oDX2yKg94/CnQjK7PPVvC6W668LC1B+1KT3X+ECL6RN0Ep5unM1N9v+Wr9JhCa3PUBu25wqkohEqgCHaCWisHasrJGEBmwkR//stbi8PxKtlZidJHViJHljSbm75dn7wWhEYqbxEt2llR9uvNoU9tnEWd79gWBOQXl2tFD9lbVos2W/WdmJMglPJuLeiz91f+gzSnD3eSCHZKkGWAPUsEg48kibUbW6qt+afmkjHi1o8sUH9DKqmU8XD1t2rRIWG23Unl7m8CcP1q3cPr28hroqfITIULhv0S5lGxqsb+V/OKy90CEmzrmqlXjoTco4PcURbNlOlt3ShA5zvPJ1sO5/eLO1n79gcYw/qFDm4NG36KN3iYw/cs9102GNugImvUrdxmlSEAaDdavs1///knQFjIEESA/UTPOSQU+1c2wzqLKym538H7wp53QAtA/q5KKyK6Kfr2Qm9wRE6sGvYxeZ9HNNusUGHnxd29GCCkvkorXZb77450gch8sZ78kqqQDuyqy5vFxtHq7W8nA9Ri96P2VryhI8iTdVbsk+E0TKUgGvYxeJ/AVGUmJLm+nlQUpISRJXCaX7FY+/imqBOiOg529aUi/WDmfrwx0AMqk+aNGH61moJyv+JnVx/MHpmgDbqFrg9wkXy4YBHoZvU7gpFhVPwEPB+1btLMA9XwCYqmgVD3/s+EgRB9zVxgYLy9wdFFBiJaZmEfWguiBem/XLtfXO0vGIXcq6Kgtt7IRVquWg42StKWgl0t2e5vApGLeJ/2qTI4FOUkagk/iIC1OiWnEghPap5cOBFHarfOqjJTJRkdgBYsHQzbNNk8liC6wO7/dvLHZ4fo8Raug+8WqgEYiBJlxKhgZI/74/Pc/RqxYsQLNum4XuIX1UKD30b6X8NwHb/hw5eHqxe9uP4SC5FEhLkLlM7efcNNMdqCkSKWID5YfOvn0Y7/seR1EF75GZNjkQRmx43NSh5bVN+94b9dxJA7aNxYBvYi+7NHhs2391bxGDOSY3zwpx1XWZA5oc8qFfLDuRNWt93y37XvQMzinAQvo5ZXrQ1+2ADyr7VCUgF1KWHNdXrpLhwI0acD6k/VVoOfABvm713C+BPyjBTZewItrC/AHHFSk92il4lBjwRc0/mwExh9fu2cjQRAmlg1czI3YVkWl2Qz+H+DPRmCutcPKI2XzFSKh/5wu6OfGxQKQpNXawP8D/NkIjICdXr5lSXxiDMW0Vgh2ZNVMnExM7j/V+Mzi6O/Kdl7iz0hgZgEk8s3/2SVPi1ProIcMg4SmUBd2FKRvdrqXDvvgx1dB3yqYf6Gb8BWmg4oXbl9peWuWddXfrnwY7XnY9j0f/IU/BTrmePkcDX1p+/+Fv/AX/kIY+D935gjnRm3Q5wAAAABJRU5ErkJggg==";
const KIMI_PNG_DATA_URI = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAF80lEQVRo3t2aT0wUVxzHv2/+7NZSWFd3SW1ql6BBuHChxZSmloQYgYsnD/bghcSLJ4LhoMcejMZIYoIntQkHL00kMR4aFTBAk5pNw6VpCQfJ1qiEP5ZlYXd258379sDshmUFlmWApS95h52dN/P5zvv93m/m93uCJNY2IYQAoAMIAmgC8AOAbwHUAwi5/+1mUwDmAEwBGAPwG4AogH8BOFwPTDLXXbgAgEYAzwCkANgAHPfC3KOu3HvaLsOQyxQAoOcxr4E3AYQB9AB4716AZdIdl6nHZTTzBLhPPgzgJwDpMgJf39MuYzg7EwAg3KnpKXP4tSJ6XGYBAIZrX+8PAHy2v3eZDbjTMVRmNl+MTzxz2dHpenp5wAlBYX5KrSJM4a+i0M2Nzk0BaDcAfJedin1vQoP22eeo7OiDUd0AtTyDxK+9kHN/A07G5c41A0CrADDqitD2mR7CX4nDPw7C/KoFQvcDVJALU1gc6IQT/wegWh/wxjQAdVlv3l9+AT1YC/OLryF0ExAC0HToh2tgftm8+nu9YqDecB1BFH8fURDJt8f58VsRAsL8BNC0NTgEqEBprbOenICQUazpCCGg6zp8Pl/umOM4sG0bSqmix5umWSBCSglbKheSOXjKDDLTL2HHxl2LKWh60c5rGAZOnTqFmzdvwjBWhy0uLuLKlSuYn5/fEj4YDKKrqwttbW15AtLpNJ4+fYqHD3+GWpmF9ecvEJoJUsGZ/QupiYdQ1iKwyUwXtbz5fD6eO3eOlmVRSkkpJWdmZhiJRDYdJ4RgIBDgtWvXuLS0lBsrpWQymeTY2BhDoRA1TVtdQnUfheGnMPyEbhJC24qtOAF+v5/t7e20bZvZNjs7y5qamg3HaJrGqqoq3r59m4lEgkopkqRSiul0ms+fP2dDQwNN09xJ7NgdAbquMxgM8s6dO0wmkwXw4+PjPHnyJA3D2Gnw815A9snfunWLmUymAP7Vq1cMBoPUdd2L6O2tACEEq6qq2NfXlwdPMmc2kUhk1ea9ef3wToAQgkePHmVfX1+e2ZCkZVkcHh5mXV2dV0/eWwFCCIZCIfb393NlZSUPPpVKcWhoiMeOHfPC5r0XoGkaA4EA7927lwevlKJlWXz8+DGPHz++G/A7EzA3N8cTJ07k4FOpVAH8kydPGIlEvDYbbwQsLCywqamJ/f39BQ6byWQ4OjrKcDjspcN6KyCdTnNiYqIAniSTySQ7Ojro8/kohChPAUopSikL4EnmXjV6e3t55MiR3ZyF0gVs1RzH4fLyMh89esT6+nr6fL7yFSClZCKRYCqVouM4ef9ZlsXJyUm2trayoqLCa5PamQClFG3b5tTUFM+fP8/u7m6+e/eu4DwpJT98+MAbN24wFArRMAyvhOxMgG3bjMViPH36NE3TpN/v55kzZxiNRmnbdp5/ZJfWkZERNjY2euXgpQuQUvL169esra3NrfNCCBqGwerqaj548IDpdLpARHY2urq6WFlZudMYUbqAeDzOzs7OgggrhKCu6wwEArx06RJjsdhHTSqRSDAajfLu3btsaGjYn0hcW1u76dfYoUOH2NLSwuHh4YIXvKz/xONxXrhwoSQBO8oFkdz0g54kUqkUotEoLl68iIGBASwtLeXGCCFgGAZ8Ph/8fn9JDHuSzLJtG3Nzc7h69SouX76MN2/eIJPJFJXN8FRA9oln+5riyNZ1I6WwvLyMwcFBtLW14f79+4jFYrm0zHbzS2vzi04xdS/HcfD27Vu8ePECur56ejweRyKR2PZsTE9Po7u7G9evX0dzczPOnj2L6enpkuppAsAMgOqtsnNr7TWb15FSwrZtOI5TQiZRQNM06LoOTdOglEImk9mWQQCYNQBMFpNeJAnbtmHbtid+QRKO45Qkfo2AKQ3A7xvl7cq85bLTLwHIAyhAujVkhN1yzUErMQ1lS0wHusinuwcst7fuwVaCnbaMWyseAWAd/EL3/2KrwQabPYbKaLPHs402e4gtttt841Ywv3eLgeE9eAF0AMy7AfZ3d5n/Y6PtNv8Bp+yd9NWMHOkAAAAASUVORK5CYII=";
const OFFICIAL_ARTWORK = {
  // ClaudeLogoArtwork — reused unchanged from block/buzz-app (claude.png)
  claude: (h, size) => h(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 32 32",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    h("image", { href: CLAUDE_PNG_DATA_URI, width: 32, height: 32 })
  ),
  // CodexLogoArtwork — OpenAI Blossom mark (block/buzz-app, OpenAI Brand Kit)
  openai: (h, size) => h(
    "svg",
    {
      width: size,
      height: size,
      fill: "currentColor",
      viewBox: "176 176 364 364",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    h("path", { d: "M508.749 317.399C516.777 287.314 508.991 253.884 485.389 230.282C461.788 206.681 428.36 198.895 398.273 206.923C376.231 184.928 343.39 174.956 311.148 183.596C278.906 192.234 255.45 217.292 247.36 247.361C217.291 255.451 192.233 278.91 183.595 311.149C174.957 343.391 184.927 376.232 206.924 398.274C198.896 428.359 206.683 461.789 230.284 485.391C253.885 508.992 287.313 516.779 317.401 508.75C339.442 530.745 372.286 540.717 404.525 532.079C436.767 523.441 460.223 498.384 468.313 468.315C498.383 460.224 523.44 436.766 532.078 404.526C540.716 372.285 530.747 339.443 508.749 317.402V317.399ZM470.899 244.776C486.892 260.77 493.488 282.601 490.687 303.412L415.577 260.046C412.411 258.218 408.509 258.218 405.345 260.046L317.401 310.82V277.526C317.401 275.191 318.652 273.005 320.676 271.837L387.644 233.174C414.178 218.353 448.346 222.223 470.901 244.776H470.899ZM357.837 311.144L398.275 334.491V381.185L357.837 404.532L317.398 381.185V334.491L357.837 311.144ZM264.776 269.693C265.207 239.305 285.644 211.649 316.453 203.393C338.3 197.54 360.505 202.744 377.127 215.573L302.014 258.937C298.848 260.764 296.898 264.144 296.898 267.798V369.346L268.065 352.699C266.043 351.531 264.776 349.353 264.776 347.017V269.691V269.693ZM203.391 316.454C209.244 294.608 224.854 277.978 244.276 269.999V356.73C244.276 360.384 246.226 363.763 249.392 365.591L337.337 416.365L308.503 433.013C306.481 434.181 303.961 434.188 301.939 433.02L234.971 394.357C208.868 378.789 195.138 347.261 203.391 316.454ZM244.775 470.9C228.781 454.906 222.186 433.075 224.986 412.264L300.096 455.63C303.263 457.457 307.164 457.457 310.328 455.63L398.273 404.856V438.149C398.273 440.485 397.022 442.671 394.997 443.839L328.029 482.502C301.495 497.322 267.327 493.452 244.772 470.9H244.775ZM450.897 445.982C450.466 476.371 430.029 504.027 399.22 512.283C377.373 518.136 355.168 512.932 338.547 500.102L413.659 456.738C416.826 454.911 418.775 451.532 418.775 447.877V346.329L447.609 362.977C449.631 364.145 450.897 366.323 450.897 368.659V445.985V445.982ZM512.282 399.221C506.429 421.068 490.819 437.697 471.397 445.676V358.946C471.397 355.292 469.448 351.912 466.281 350.085L378.336 299.311L407.17 282.663C409.192 281.495 411.712 281.487 413.734 282.655L480.702 321.318C506.805 336.887 520.536 368.415 512.282 399.221Z" })
  ),
  // DeepSeekLogoArtwork — MIT © DeepSeek, Wikimedia Commons (block/buzz-app)
  deepseek: (h, size) => h(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 30 30",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    h("path", { fill: `${H}4D6BFE`, d: "M27.501 8.46875C27.249 8.3457 27.1406 8.58008 26.9932 8.69922C26.9434 8.73828 26.9004 8.78906 26.8584 8.83398C26.4902 9.22852 26.0605 9.48633 25.5 9.45508C24.6787 9.41016 23.9785 9.66797 23.3594 10.2969C23.2275 9.52148 22.79 9.05859 22.125 8.76172C21.7764 8.60742 21.4238 8.45312 21.1807 8.11719C21.0098 7.87891 20.9639 7.61328 20.8779 7.35156C20.8242 7.19336 20.7695 7.03125 20.5879 7.00391C20.3906 6.97266 20.3135 7.13867 20.2363 7.27734C19.9258 7.84375 19.8066 8.46875 19.8174 9.10156C19.8447 10.5234 20.4453 11.6562 21.6367 12.4629C21.7725 12.5547 21.8076 12.6484 21.7646 12.7832C21.6836 13.0605 21.5869 13.3301 21.501 13.6074C21.4473 13.7852 21.3662 13.8242 21.1768 13.7461C20.5225 13.4727 19.957 13.0684 19.458 12.5781C18.6104 11.7578 17.8438 10.8516 16.8877 10.1426C16.6631 9.97656 16.4395 9.82227 16.207 9.67578C15.2314 8.72656 16.335 7.94727 16.5898 7.85547C16.8574 7.75977 16.6826 7.42773 15.8193 7.43164C14.957 7.43555 14.167 7.72461 13.1611 8.10938C13.0137 8.16797 12.8594 8.21094 12.7002 8.24414C11.7871 8.07227 10.8389 8.0332 9.84766 8.14453C7.98242 8.35352 6.49219 9.23633 5.39648 10.7441C4.08105 12.5547 3.77148 14.6133 4.15039 16.7617C4.54883 19.0234 5.70215 20.8984 7.47559 22.3633C9.31348 23.8809 11.4307 24.625 13.8457 24.4824C15.3125 24.3984 16.9463 24.2012 18.7881 22.6406C19.2529 22.8711 19.7402 22.9629 20.5498 23.0332C21.1729 23.0918 21.7725 23.002 22.2373 22.9062C22.9648 22.752 22.9141 22.0781 22.6514 21.9531C20.5186 20.959 20.9863 21.3633 20.5605 21.0371C21.6445 19.752 23.2783 18.418 23.917 14.0977C23.9668 13.7539 23.9238 13.5391 23.917 13.2598C23.9131 13.0918 23.9512 13.0254 24.1445 13.0059C24.6787 12.9453 25.1973 12.7988 25.6738 12.5352C27.0557 11.7793 27.6123 10.5391 27.7441 9.05078C27.7637 8.82422 27.7402 8.58789 27.501 8.46875ZM15.46 21.8613C13.3926 20.2344 12.3906 19.6992 11.9766 19.7227C11.5898 19.7441 11.6592 20.1875 11.7441 20.4766C11.833 20.7617 11.9492 20.959 12.1123 21.209C12.2246 21.375 12.3018 21.623 12 21.8066C11.334 22.2207 10.1768 21.668 10.1221 21.6406C8.77539 20.8477 7.64941 19.7988 6.85547 18.3652C6.08984 16.9844 5.64453 15.5039 5.57129 13.9238C5.55176 13.541 5.66406 13.4062 6.04297 13.3379C6.54199 13.2461 7.05762 13.2266 7.55664 13.2988C9.66602 13.6074 11.4619 14.5527 12.9668 16.0469C13.8262 16.9004 14.4766 17.918 15.1465 18.9121C15.8584 19.9688 16.625 20.9746 17.6006 21.7988C17.9443 22.0879 18.2197 22.3086 18.4824 22.4707C17.6895 22.5586 16.3652 22.5781 15.46 21.8613ZM16.4502 15.4805C16.4502 15.3105 16.5859 15.1758 16.7568 15.1758C16.7949 15.1758 16.8301 15.1836 16.8613 15.1953C16.9033 15.2109 16.9424 15.2344 16.9727 15.2695C17.0273 15.3223 17.0586 15.4004 17.0586 15.4805C17.0586 15.6504 16.9229 15.7852 16.7529 15.7852C16.582 15.7852 16.4502 15.6504 16.4502 15.4805ZM19.5273 17.0625C19.3301 17.1426 19.1328 17.2129 18.9434 17.2207C18.6494 17.2344 18.3281 17.1152 18.1533 16.9688C17.8828 16.7422 17.6895 16.6152 17.6074 16.2168C17.5732 16.0469 17.5928 15.7852 17.623 15.6348C17.6934 15.3105 17.6152 15.1035 17.3877 14.9141C17.2012 14.7598 16.9658 14.7188 16.7061 14.7188C16.6094 14.7188 16.5205 14.6758 16.4541 14.6406C16.3457 14.5859 16.2568 14.4512 16.3418 14.2852C16.3691 14.2324 16.501 14.1016 16.5322 14.0781C16.8838 13.877 17.29 13.9434 17.666 14.0938C18.0146 14.2363 18.2773 14.498 18.6562 14.8672C19.0439 15.3145 19.1133 15.4395 19.334 15.7734C19.5078 16.0371 19.667 16.3066 19.7754 16.6152C19.8408 16.8066 19.7559 16.9648 19.5273 17.0625Z" })
  ),
  // GrokLogoArtwork — Public Domain, Wikimedia Commons (block/buzz-app)
  grok: (h, size) => h(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 34 34",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    h("path", { fill: "currentColor", d: "M13.2371 21.0407L24.3186 12.8506C24.8619 12.4491 25.6384 12.6057 25.8973 13.2294C27.2597 16.5185 26.651 20.4712 23.9403 23.1851C21.2297 25.8989 17.4581 26.4941 14.0108 25.1386L10.2449 26.8843C15.6463 30.5806 22.2053 29.6665 26.304 25.5601C29.5551 22.3051 30.562 17.8683 29.6205 13.8673L29.629 13.8758C28.2637 7.99809 29.9647 5.64871 33.449 0.844576C33.5314 0.730667 33.6139 0.616757 33.6964 0.5L29.1113 5.09055V5.07631L13.2343 21.0436" }),
    h("path", { fill: "currentColor", d: "M10.9503 23.0313C7.07343 19.3235 7.74185 13.5853 11.0498 10.2763C13.4959 7.82722 17.5036 6.82767 21.0021 8.2971L24.7595 6.55998C24.0826 6.07017 23.215 5.54334 22.2195 5.17313C17.7198 3.31926 12.3326 4.24192 8.67479 7.90126C5.15635 11.4239 4.0499 16.8403 5.94992 21.4622C7.36924 24.9165 5.04257 27.3598 2.69884 29.826C1.86829 30.7002 1.0349 31.5745 0.36364 32.5L10.9474 23.0341" })
  ),
  // ZaiLogoArtwork — Public Domain, Z.ai official favicon (block/buzz-app)
  glm: (h, size) => h(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 30 30",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    h("path", {
      fill: `${H}2D2D2D`,
      stroke: `${H}FFF`,
      strokeWidth: "0.6317",
      strokeMiterlimit: "10",
      d: "M24.51,28.51H5.49c-2.21,0-4-1.79-4-4V5.49c0-2.21,1.79-4,4-4h19.03c2.21,0,4,1.79,4,4v19.03   C28.51,26.72,26.72,28.51,24.51,28.51z"
    }),
    h("path", { fill: `${H}FFF`, d: "M15.47,7.1l-1.3,1.85c-0.2,0.29-0.54,0.47-0.9,0.47h-7.1V7.09C6.16,7.1,15.47,7.1,15.47,7.1z" }),
    h("polygon", { fill: `${H}FFF`, points: "24.3,7.1 13.14,22.91 5.7,22.91 16.86,7.1" }),
    h("path", { fill: `${H}FFF`, d: "M14.53,22.91l1.31-1.86c0.2-0.29,0.54-0.47,0.9-0.47h7.09v2.33H14.53z" })
  ),
  // KimiLogoArtwork — Moonshot Kimi official favicon (block/buzz-app, kimi.png)
  kimi: (h, size) => h(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 48 48",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    h("image", { href: KIMI_PNG_DATA_URI, width: 48, height: 48 })
  ),
  // GooseLogoArtwork — Apache-2.0 © Block, Inc. (block/buzz-app)
  goose: (h, size) => h(
    "svg",
    {
      width: size,
      height: size,
      fill: "currentColor",
      viewBox: "0 0 45 45",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    h("path", { d: "M43.2098 39.2492L39.8118 36.4522C37.9646 34.9318 36.3923 33.1051 35.1631 31.0529C33.4647 28.2172 31.1178 25.8243 28.3164 24.071L26.9482 23.2744C26.4794 22.9485 26.1525 22.4405 26.106 21.8675C26.0762 21.4981 26.1647 21.1678 26.3712 20.8771C27.0837 19.873 30.9617 15.6995 31.6365 15.1411C32.5056 14.4228 33.4739 13.8253 34.3724 13.1412C34.5001 13.0438 34.6283 12.9469 34.7545 12.8481C34.7589 12.8437 34.7653 12.8403 34.7692 12.8363C35.0574 12.6088 35.3295 12.3671 35.5458 12.0803C36.5993 10.8604 36.5783 9.82938 36.5783 9.82938C36.5783 9.82938 36.5793 9.8284 36.5798 9.82791C36.4677 9.5534 36.0645 8.69902 35.2449 8.29825C35.9696 8.28406 36.7872 8.55564 37.1582 8.91873C37.6039 8.21947 37.8922 7.76585 38.3404 7.00347C38.4471 6.82241 38.5038 6.48771 38.2998 6.30029C38.2998 6.30029 38.2988 6.30029 38.2978 6.30029C38.2978 6.30029 38.2978 6.29931 38.2978 6.29833C38.2939 6.29442 38.289 6.29148 38.2851 6.28757C38.2812 6.28365 38.2787 6.27925 38.2743 6.27485C38.2743 6.27485 38.2734 6.27485 38.2724 6.27485C38.2724 6.27485 38.2724 6.27387 38.2724 6.27289C38.2641 6.26457 38.2548 6.25821 38.246 6.25038C38.2406 6.245 38.2362 6.23864 38.2313 6.23276C38.2254 6.22787 38.219 6.22347 38.2137 6.21808C38.2053 6.20977 38.2 6.19949 38.1911 6.19166C38.1911 6.19166 38.1897 6.19117 38.1892 6.19166C38.1892 6.19166 38.1892 6.19068 38.1892 6.1897C38.1853 6.18579 38.1804 6.18285 38.1765 6.17894C38.1726 6.17502 38.1696 6.17013 38.1657 6.16621C38.1657 6.16621 38.1642 6.16572 38.1637 6.16621C38.1637 6.16621 38.1637 6.16524 38.1637 6.16426C37.9763 5.9602 37.6416 6.01697 37.4606 6.12364C36.4692 6.70693 35.5047 7.33475 34.6351 7.88525C34.6351 7.88525 33.6046 7.86372 32.3842 8.91775C32.097 9.13452 31.8552 9.4066 31.6282 9.69433C31.6238 9.69873 31.6199 9.7046 31.6164 9.70901C31.5171 9.83476 31.4202 9.96297 31.3233 10.0912C30.6387 10.9901 30.0417 11.958 29.3234 12.8271C28.7656 13.5023 24.5915 17.3798 23.5874 18.0923C23.2967 18.2988 22.9669 18.3879 22.597 18.3575C22.0245 18.3115 21.5161 17.9842 21.1902 17.5154L20.3935 16.1472C18.6402 13.3448 16.2474 10.9989 13.4117 9.30041C11.3594 8.0712 9.5332 6.49847 8.01234 4.65172L5.2153 1.25377C5.0773 1.08642 4.81306 1.11382 4.71422 1.30662C4.39615 1.92612 3.78888 3.23411 3.32353 4.99327C3.31227 5.03487 3.32206 5.07891 3.34946 5.11218C3.92786 5.81095 5.26717 7.35089 6.8624 8.65351C6.97348 8.74403 6.88246 8.92313 6.74447 8.88496C5.36846 8.51013 4.03062 7.90825 3.02944 7.39542C2.94772 7.35383 2.84887 7.4057 2.83713 7.49672C2.68152 8.74354 2.64139 10.1127 2.80581 11.5562C2.8107 11.6032 2.84055 11.6438 2.8841 11.6629C4.02572 12.1596 5.85143 12.8804 7.76816 13.3389C7.90713 13.3722 7.90273 13.5723 7.76229 13.5992C6.26982 13.8801 4.70688 13.9427 3.43656 13.9261C3.3475 13.9251 3.28193 14.0093 3.30591 14.0949C3.56085 14.9958 3.90632 15.9118 4.3619 16.8342C4.55029 17.2487 4.75532 17.6553 4.97504 18.0532C5.01271 18.1212 5.08562 18.1618 5.16343 18.1584C6.21207 18.107 7.47946 17.9964 8.75369 17.7713C8.97095 17.7331 9.08741 18.0189 8.90391 18.1417C8.03877 18.7201 7.11588 19.2183 6.25758 19.6283C6.14259 19.6836 6.1054 19.8304 6.18125 19.9327C6.69114 20.6236 7.25191 21.2774 7.86114 21.8866C7.86114 21.8866 10.8608 24.9763 10.9425 25.2185C12.6928 23.4261 15.5701 21.4394 18.7474 19.7047C14.4921 23.1672 12.1198 25.7235 10.9258 27.1758L10.0935 28.3439C9.66091 28.9507 9.2856 29.5951 8.97193 30.2709C7.92231 32.5292 6.19201 37.0966 6.19201 37.0966C6.0594 37.4543 6.16755 37.8072 6.39753 38.0371C6.40292 38.0425 6.4083 38.0479 6.41417 38.0528C6.41955 38.0582 6.42445 38.0641 6.42983 38.0694C6.66031 38.2999 7.01263 38.4076 7.37033 38.275C7.37033 38.275 11.9368 36.5447 14.1961 35.495C14.8719 35.1814 15.5168 34.8056 16.1231 34.3735L17.4095 33.457C18.0907 32.9715 19.0234 33.0489 19.615 33.6405L22.5804 36.6058C23.1896 37.2151 23.8433 37.7758 24.5343 38.2857C24.637 38.3611 24.7833 38.3244 24.8386 38.2094C25.2492 37.3516 25.7473 36.4277 26.3252 35.5631C26.4481 35.3796 26.7343 35.4965 26.6957 35.7133C26.4701 36.988 26.3605 38.2554 26.3086 39.3035C26.3047 39.3809 26.3458 39.4543 26.4138 39.4919C26.8112 39.7121 27.2178 39.9172 27.6327 40.1051C28.5551 40.5606 29.4717 40.9066 30.3721 41.1611C30.4577 41.185 30.5419 41.1195 30.5409 41.0304C30.5237 39.7596 30.5864 38.1967 30.8677 36.7047C30.8942 36.5638 31.0943 36.5593 31.1281 36.6988C31.5861 38.616 32.3069 40.4417 32.8041 41.5829C32.8231 41.6264 32.8633 41.6558 32.9107 41.6612C34.3543 41.8256 35.7234 41.7855 36.9703 41.6298C37.0618 41.6186 37.1136 41.5197 37.0715 41.4375C36.5587 40.4364 35.9568 39.0975 35.582 37.7225C35.5443 37.584 35.7229 37.4935 35.8135 37.6046C37.1161 39.1998 38.656 40.5391 39.3548 41.1175C39.3881 41.1449 39.4326 41.1542 39.4737 41.1434C41.2333 40.6786 42.5413 40.0713 43.1604 39.7528C43.3532 39.6539 43.3806 39.3897 43.2132 39.2517L43.2098 39.2492Z" })
  ),
  // PiLogoArtwork — MIT © 2026 Earendil Inc. (block/buzz-app)
  pi: (h, size) => h(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 800 800",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    h("rect", { width: 800, height: 800, rx: 120, fill: `${H}09090b` }),
    h("path", { fill: `${H}fff`, fillRule: "evenodd", d: "M165.29 165.29 H517.36 V400 H400 V517.36 H282.65 V634.72 H165.29 Z M282.65 282.65 V400 H400 V282.65 Z" }),
    h("path", { fill: `${H}fff`, d: "M517.36 400 H634.72 V634.72 H517.36 Z" })
  ),
  // Gemini — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, gemini.svg)
  gemini: (h, size) => h(
    "svg",
    {
      width: size,
      height: size,
      fill: "currentColor",
      fillRule: "evenodd",
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    h("path", { d: "M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z" })
  ),
  // Google — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, google-color.svg)
  google: (h, size) => h(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    h("path", { fill: `${H}4285F4`, d: "M23 12.245c0-.905-.075-1.565-.236-2.25h-10.54v4.083h6.186c-.124 1.014-.797 2.542-2.294 3.569l-.021.136 3.332 2.53.23.022C21.779 18.417 23 15.593 23 12.245z" }),
    h("path", { fill: `${H}34A853`, d: "M12.225 23c3.03 0 5.574-.978 7.433-2.665l-3.542-2.688c-.948.648-2.22 1.1-3.891 1.1a6.745 6.745 0 01-6.386-4.572l-.132.011-3.465 2.628-.045.124C4.043 20.531 7.835 23 12.225 23z" }),
    h("path", { fill: `${H}FBBC05`, d: "M5.84 14.175A6.65 6.65 0 015.463 12c0-.758.138-1.491.361-2.175l-.006-.147-3.508-2.67-.115.054A10.831 10.831 0 001 12c0 1.772.436 3.447 1.197 4.938l3.642-2.763z" }),
    h("path", { fill: `${H}EB4335`, d: "M12.225 5.253c2.108 0 3.529.892 4.34 1.638l3.167-3.031C17.787 2.088 15.255 1 12.225 1 7.834 1 4.043 3.469 2.197 7.062l3.63 2.763a6.77 6.77 0 016.398-4.572z" })
  ),
  // NVIDIA — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, nvidia.svg)
  nvidia: (h, size) => h(
    "svg",
    {
      width: size,
      height: size,
      fill: "currentColor",
      fillRule: "evenodd",
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    h("path", { d: "M10.212 8.976V7.62c.127-.01.256-.017.388-.021 3.596-.117 5.957 3.184 5.957 3.184s-2.548 3.647-5.282 3.647a3.227 3.227 0 01-1.063-.175v-4.109c1.4.174 1.681.812 2.523 2.258l1.873-1.627a4.905 4.905 0 00-3.67-1.846 6.594 6.594 0 00-.729.044m0-4.476v2.025c.13-.01.259-.019.388-.024 5.002-.174 8.261 4.226 8.261 4.226s-3.743 4.69-7.643 4.69c-.338 0-.675-.031-1.007-.092v1.25c.278.038.558.057.838.057 3.629 0 6.253-1.91 8.794-4.169.421.347 2.146 1.193 2.501 1.564-2.416 2.083-8.048 3.763-11.24 3.763-.308 0-.603-.02-.894-.048V19.5H24v-15H10.21zm0 9.756v1.068c-3.356-.616-4.287-4.21-4.287-4.21a7.173 7.173 0 014.287-2.138v1.172h-.005a3.182 3.182 0 00-2.502 1.178s.615 2.276 2.507 2.931m-5.961-3.3c1.436-1.935 3.604-3.148 5.961-3.336V6.523C5.81 6.887 2 10.723 2 10.723s2.158 6.427 8.21 7.015v-1.166C5.77 16 4.25 10.958 4.25 10.958h-.002z" })
  ),
  // Mistral — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, mistral.svg)
  mistral: (h, size) => h(
    "svg",
    {
      width: size,
      height: size,
      fill: "currentColor",
      fillRule: "evenodd",
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    h("path", { clipRule: "evenodd", d: "M3.428 3.4h3.429v3.428h3.429v3.429h-.002 3.431V6.828h3.427V3.4h3.43v13.714H24v3.429H13.714v-3.428h-3.428v-3.429h-3.43v3.428h3.43v3.429H0v-3.429h3.428V3.4zm10.286 13.715h3.428v-3.429h-3.427v3.429z" })
  ),
  // Meta / Llama — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, meta.svg)
  llama: (h, size) => h(
    "svg",
    {
      width: size,
      height: size,
      fill: "currentColor",
      fillRule: "evenodd",
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    h("path", { d: "M6.897 4c1.915 0 3.516.932 5.43 3.376l.282-.373c.19-.246.383-.484.58-.71l.313-.35C14.588 4.788 15.792 4 17.225 4c1.273 0 2.469.557 3.491 1.516l.218.213c1.73 1.765 2.917 4.71 3.053 8.026l.011.392.002.25c0 1.501-.28 2.759-.818 3.7l-.14.23-.108.153c-.301.42-.664.758-1.086 1.009l-.265.142-.087.04a3.493 3.493 0 01-.302.118 4.117 4.117 0 01-1.33.208c-.524 0-.996-.067-1.438-.215-.614-.204-1.163-.56-1.726-1.116l-.227-.235c-.753-.812-1.534-1.976-2.493-3.586l-1.43-2.41-.544-.895-1.766 3.13-.343.592C7.597 19.156 6.227 20 4.356 20c-1.21 0-2.205-.42-2.936-1.182l-.168-.184c-.484-.573-.837-1.311-1.043-2.189l-.067-.32a8.69 8.69 0 01-.136-1.288L0 14.468c.002-.745.06-1.49.174-2.23l.1-.573c.298-1.53.828-2.958 1.536-4.157l.209-.34c1.177-1.83 2.789-3.053 4.615-3.16L6.897 4zm-.033 2.615l-.201.01c-.83.083-1.606.673-2.252 1.577l-.138.199-.01.018c-.67 1.017-1.185 2.378-1.456 3.845l-.004.022a12.591 12.591 0 00-.207 2.254l.002.188c.004.18.017.36.04.54l.043.291c.092.503.257.908.486 1.208l.117.137c.303.323.698.492 1.17.492 1.1 0 1.796-.676 3.696-3.641l2.175-3.4.454-.701-.139-.198C9.11 7.3 8.084 6.616 6.864 6.616zm10.196-.552l-.176.007c-.635.048-1.223.359-1.82.933l-.196.198c-.439.462-.887 1.064-1.367 1.807l.266.398c.18.274.362.56.55.858l.293.475 1.396 2.335.695 1.114c.583.926 1.03 1.6 1.408 2.082l.213.262c.282.326.529.54.777.673l.102.05c.227.1.457.138.718.138.176.002.35-.023.518-.073.338-.104.61-.32.813-.637l.095-.163.077-.162c.194-.459.29-1.06.29-1.785l-.006-.449c-.08-2.871-.938-5.372-2.2-6.798l-.176-.189c-.67-.683-1.444-1.074-2.27-1.074z" })
  ),
  // Qwen — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, qwen.svg)
  qwen: (h, size) => h(
    "svg",
    {
      width: size,
      height: size,
      fill: "currentColor",
      fillRule: "evenodd",
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    h("path", { d: "M19.713 2.825h-5.907c0-.251-.066-.503-.196-.728L12.819.728A1.46 1.46 0 0 0 11.559 0h-1.58c-.52 0-1 .275-1.26.728l-2.42 4.19a1.45 1.45 0 0 0 0 1.453l.791 1.37c.26.448.74.727 1.26.727h11.36c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-.79-1.37a1.46 1.46 0 0 0-1.26-.728zM.195 9.905l2.951 5.115a1.46 1.46 0 0 0-.531.531l-.791 1.37a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h4.84c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451L5.086 7.083a1.46 1.46 0 0 0-1.26-.728h-1.58c-.52 0-1 .276-1.26.728l-.79 1.37a1.45 1.45 0 0 0 0 1.452m15.888 13.367 2.951-5.115c.217.125.469.196.728.196h1.582c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-2.42-4.191a1.46 1.46 0 0 0-1.259-.728h-1.582c-.52 0-1 .276-1.259.728l-5.678 9.838a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h1.582c.52 0 1-.275 1.26-.728z" })
  ),
  // MiniMax — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, minimax.svg)
  minimax: (h, size) => h(
    "svg",
    {
      width: size,
      height: size,
      fill: "currentColor",
      fillRule: "evenodd",
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    h("path", { d: "M16.278 2c1.156 0 2.093.927 2.093 2.07v12.501a.74.74 0 00.744.709.74.74 0 00.743-.709V9.099a2.06 2.06 0 012.071-2.049A2.06 2.06 0 0124 9.1v6.561a.649.649 0 01-.652.645.649.649 0 01-.653-.645V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v7.472a2.037 2.037 0 01-2.048 2.026 2.037 2.037 0 01-2.048-2.026v-12.5a.785.785 0 00-.788-.753.785.785 0 00-.789.752l-.001 15.904A2.037 2.037 0 0113.441 22a2.037 2.037 0 01-2.048-2.026V18.04c0-.356.292-.645.652-.645.36 0 .652.289.652.645v1.934c0 .263.142.506.372.638.23.131.514.131.744 0a.734.734 0 00.372-.638V4.07c0-1.143.937-2.07 2.093-2.07zm-5.674 0c1.156 0 2.093.927 2.093 2.07v11.523a.648.648 0 01-.652.645.648.648 0 01-.652-.645V4.07a.785.785 0 00-.789-.78.785.785 0 00-.789.78v14.013a2.06 2.06 0 01-2.07 2.048 2.06 2.06 0 01-2.071-2.048V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v3.8a2.06 2.06 0 01-2.071 2.049A2.06 2.06 0 010 12.9v-1.378c0-.357.292-.646.652-.646.36 0 .653.29.653.646V12.9c0 .418.343.757.766.757s.766-.339.766-.757V9.099a2.06 2.06 0 012.07-2.048 2.06 2.06 0 012.071 2.048v8.984c0 .419.343.758.767.758.423 0 .766-.339.766-.758V4.07c0-1.143.937-2.07 2.093-2.07z" })
  ),
  // Antigravity — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, antigravity.svg)
  antigravity: (h, size) => h(
    "svg",
    {
      width: size,
      height: size,
      fill: "currentColor",
      fillRule: "evenodd",
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    h("path", { d: "M21.751 22.607c1.34 1.005 3.35.335 1.508-1.508C17.73 15.74 18.904 1 12.037 1 5.17 1 6.342 15.74.815 21.1c-2.01 2.009.167 2.511 1.507 1.506 5.192-3.517 4.857-9.714 9.715-9.714 4.857 0 4.522 6.197 9.714 9.715z" })
  )
};
function renderNeutralMonogram(h, brand, size, label) {
  const char = brand !== "unknown" ? BRAND_MONOGRAM_CHAR[brand] : (label || "M").trim().charAt(0).toUpperCase() || "•";
  return h(
    "span",
    {
      className: "nm-brand-monogram",
      "data-monogram": "true",
      "aria-hidden": "true",
      style: {
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: `${size}px`,
        height: `${size}px`,
        fontSize: `${Math.max(10, Math.round(size * 0.68))}px`,
        fontWeight: 600,
        lineHeight: 1,
        color: "var(--nm-muted, currentColor)",
        userSelect: "none"
      }
    },
    char
  );
}
function renderBrandIcon(React, props) {
  const h = React.createElement;
  const brand = props.brand || resolveBrandFromModelOrPlatform({
    model: props.model,
    platform: props.platform,
    groupId: props.groupId,
    groupLabel: props.groupLabel
  });
  const rawSize = typeof props.size === "number" && Number.isFinite(props.size) ? props.size : 16;
  const size = Math.max(14, Math.min(48, Math.round(rawSize)));
  const brandTitle = props.title || BRAND_DISPLAY_NAMES[brand] || "Modelo";
  const hostIcons = props.hostIcons || (props.hostUI ? detectHostBrandIcons(props.hostUI) : null);
  const HostComp = hostIcons && (brand === "claude" ? hostIcons.claude : brand === "openai" ? hostIcons.openai : brand === "grok" ? hostIcons.grok : brand === "deepseek" ? hostIcons.deepseek : brand === "glm" ? hostIcons.glm : brand === "kimi" ? hostIcons.kimi : brand === "goose" ? hostIcons.goose : brand === "pi" ? hostIcons.pi : null);
  const officialRenderer = OFFICIAL_ARTWORK[brand];
  const iconContent = typeof HostComp === "function" ? h(HostComp, { size }) : typeof officialRenderer === "function" ? officialRenderer(h, size) : renderNeutralMonogram(h, brand, size, String(props.model || props.groupLabel || brandTitle));
  return h(
    "span",
    {
      className: props.className ? `nm-brand-logo ${props.className}` : "nm-brand-logo",
      "data-brand": brand,
      "data-host-icon": typeof HostComp === "function" ? "true" : "false",
      "data-official-artwork": typeof officialRenderer === "function" ? "true" : "false",
      title: brandTitle,
      "aria-label": brandTitle,
      role: "img",
      style: {
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: `${size}px`,
        height: `${size}px`,
        flexShrink: 0,
        color: "currentColor",
        verticalAlign: "middle",
        lineHeight: 1
      }
    },
    iconContent
  );
}
const ICON_ACTION_CSS = `
[data-nexusmind-root="true"] .nm-icon-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  min-width: 28px;
  min-height: 28px;
  padding: 0;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--nm-fg-secondary);
  cursor: pointer;
  flex-shrink: 0;
  transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease, opacity 0.12s ease;
}

[data-nexusmind-root="true"] .nm-icon-action:hover:not(:disabled) {
  background: var(--nm-surface);
  border-color: var(--nm-border);
  color: var(--nm-fg);
}

[data-nexusmind-root="true"] .nm-icon-action[data-active="true"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
  color: var(--nm-primary-text);
}

[data-nexusmind-root="true"] .nm-icon-action[data-destructive="true"]:hover:not(:disabled) {
  background: var(--nm-danger-soft);
  border-color: var(--nm-danger-border);
  color: var(--nm-danger);
}

[data-nexusmind-root="true"] .nm-icon-action[data-destructive="true"][data-active="true"] {
  background: var(--nm-danger-soft);
  border-color: var(--nm-danger-border);
  color: var(--nm-danger);
}

[data-nexusmind-root="true"] .nm-icon-action:focus-visible {
  outline: 2px solid var(--nm-primary, var(--affordance-accent-prominent));
  outline-offset: 2px;
}

[data-nexusmind-root="true"] .nm-icon-action:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

[data-nexusmind-root="true"] .nm-icon-action-group {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 9px;
  background: var(--nm-inset);
  border: 1px solid var(--nm-border);
  flex-shrink: 0;
}

[data-nexusmind-root="true"] .nm-icon-action-group .nm-icon-action {
  width: 28px;
  height: 28px;
  border-radius: 7px;
}

[data-nexusmind-root="true"] .nm-icon-action-bar {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  flex-wrap: nowrap;
  flex-shrink: 0;
}
`;
function renderActionGlyphSvg(React, kind, size = 16) {
  const h = React.createElement;
  const base = {
    viewBox: "0 0 24 24",
    width: size,
    height: size,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
    focusable: "false",
    style: { display: "block", flexShrink: 0 }
  };
  switch (kind) {
    case "test":
      return h(
        "svg",
        base,
        h("polyline", { points: "22 12 18 12 15 21 9 3 6 12 2 12" })
      );
    case "qualify":
      return h(
        "svg",
        base,
        h("path", {
          d: "m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"
        })
      );
    case "auto":
      return h(
        "svg",
        base,
        h("circle", { cx: 12, cy: 12, r: 3 }),
        h("path", {
          d: "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.78 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.73 0-1.25.4-1.51 1z"
        })
      );
    case "vip":
      return h(
        "svg",
        base,
        h("path", { d: "M3 18h18l-1.5-9-4.5 4-3-6-3 6-4.5-4L3 18z" })
      );
    case "block":
      return h(
        "svg",
        base,
        h("circle", { cx: 12, cy: 12, r: 9 }),
        h("line", { x1: 5.6, y1: 5.6, x2: 18.4, y2: 18.4 })
      );
    case "power":
    default:
      return h(
        "svg",
        base,
        h("path", { d: "M18.36 6.64a9 9 0 1 1-12.73 0" }),
        h("line", { x1: 12, y1: 2, x2: 12, y2: 12 })
      );
  }
}
function renderIconAction(React, props) {
  var _a, _b;
  const h = React.createElement;
  const label = props["aria-label"];
  const tooltipText = props.title || label;
  const iconEl = renderActionGlyphSvg(React, props.kind, 16);
  const HostIconButton = (_a = props.hostUI) == null ? void 0 : _a.IconButton;
  const HostTooltip = (_b = props.hostUI) == null ? void 0 : _b.Tooltip;
  let buttonNode;
  if (typeof HostIconButton === "function") {
    const variant = props.destructive ? "destructive-quiet" : props.active ? "tint" : "bare";
    buttonNode = h(HostIconButton, {
      "aria-label": label,
      "aria-pressed": props.active !== void 0 ? props.active ? "true" : "false" : void 0,
      icon: iconEl,
      variant,
      size: "xs",
      shape: "control",
      disabled: Boolean(props.disabled || props.busy),
      title: tooltipText,
      onClick: props.onClick,
      ...props.dataAttrs || {}
    });
  } else {
    buttonNode = h(
      "button",
      {
        type: "button",
        className: "nm-icon-action",
        "aria-label": label,
        "aria-pressed": props.active !== void 0 ? props.active ? "true" : "false" : void 0,
        "data-active": props.active ? "true" : "false",
        "data-destructive": props.destructive ? "true" : void 0,
        "data-busy": props.busy ? "true" : void 0,
        "data-icon-action": props.kind,
        title: tooltipText,
        disabled: Boolean(props.disabled || props.busy),
        onClick: props.onClick,
        ...props.dataAttrs || {}
      },
      iconEl
    );
  }
  if (typeof HostTooltip === "function" && tooltipText) {
    return h(HostTooltip, { content: tooltipText }, buttonNode);
  }
  return buttonNode;
}
function renderIconActionGroup(React, label, children) {
  const h = React.createElement;
  return h(
    "div",
    {
      className: "nm-icon-action-group",
      role: "group",
      "aria-label": label
    },
    ...children
  );
}
function resolveNativeAgentActivityTab(ctx, target) {
  var _a, _b;
  if (!target) return null;
  try {
    const agentsApi = ctx == null ? void 0 : ctx.agents;
    const snapAgents = Array.isArray((_b = (_a = agentsApi == null ? void 0 : agentsApi.snapshot) == null ? void 0 : _a.call(agentsApi)) == null ? void 0 : _b.agents) ? agentsApi.snapshot().agents : [];
    const pkLow = String(target.pubkey || "").trim().toLowerCase();
    const keyStr = String(target.agentKey || "").trim();
    const nameLow = String(target.name || "").trim().toLowerCase();
    const rawAgent = (keyStr ? snapAgents.find((a) => String((a == null ? void 0 : a.key) || "") === keyStr) : null) || (pkLow ? snapAgents.find((a) => String((a == null ? void 0 : a.pubkey) || "").toLowerCase() === pkLow) : null) || (nameLow ? snapAgents.find((a) => String((a == null ? void 0 : a.name) || "").toLowerCase() === nameLow) : null) || null;
    if (!rawAgent) return null;
    const types = typeof (agentsApi == null ? void 0 : agentsApi.types) === "function" ? agentsApi.types() : [];
    const agentType = types.find((t) => String((t == null ? void 0 : t.key) || "") === String(rawAgent.type || ""));
    const tabs = Array.isArray(agentType == null ? void 0 : agentType.tabs) ? agentType.tabs : [];
    const activityTab = tabs.find((t) => (t == null ? void 0 : t.role) === "activity" && typeof (t == null ? void 0 : t.component) === "function") || tabs.find(
      (t) => typeof (t == null ? void 0 : t.component) === "function" && /activity|transcript/i.test(String((t == null ? void 0 : t.id) || (t == null ? void 0 : t.title) || ""))
    ) || null;
    if (!(activityTab == null ? void 0 : activityTab.component)) return null;
    return { rawAgent, ActivityTabComponent: activityTab.component };
  } catch {
    return null;
  }
}
function createNexusAgentActivityDrawer(ctx) {
  const React = ctx.react;
  const h = React.createElement;
  const ErrorBoundary = typeof (React == null ? void 0 : React.Component) === "function" ? class NexusActivityErrorBoundary extends React.Component {
    constructor(props) {
      super(props);
      this.state = { error: null };
    }
    static getDerivedStateFromError(err) {
      return { error: err instanceof Error ? err.message : String(err || "Erro ao renderizar Transcript") };
    }
    componentDidUpdate(prevProps) {
      if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
        this.setState({ error: null });
      }
    }
    render() {
      if (this.state.error) {
        return h(
          "div",
          { style: { padding: "16px", display: "flex", flexDirection: "column", gap: "8px", fontSize: "12px" } },
          h("div", { style: { fontWeight: 600, color: "var(--nm-danger)" } }, "Não foi possível renderizar o Transcript nativo aqui."),
          h("div", { className: "nm-mono", style: { fontSize: "11px", color: "var(--nm-muted)" } }, this.state.error)
        );
      }
      return this.props.children;
    }
  } : ({ children }) => children ?? null;
  return function NexusAgentActivityDrawer({
    target,
    onClose
  }) {
    var _a, _b;
    React.useEffect(() => {
      if (!target) return;
      const onKey = (ev) => {
        if (ev.key === "Escape") onClose();
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }, [target, onClose]);
    const resolved = React.useMemo(
      () => resolveNativeAgentActivityTab(ctx, target),
      [target == null ? void 0 : target.agentKey, target == null ? void 0 : target.pubkey, target == null ? void 0 : target.name, target == null ? void 0 : target.opening]
    );
    const noopDone = React.useCallback(() => {
    }, []);
    const noopSave = React.useCallback(async () => {
    }, []);
    const conversation = React.useMemo(() => {
      if (!(target == null ? void 0 : target.channelId)) return void 0;
      return {
        channelId: target.channelId,
        ...target.rootId ? { rootId: target.rootId } : {}
      };
    }, [target == null ? void 0 : target.channelId, target == null ? void 0 : target.rootId]);
    const initialTranscript = React.useMemo(() => {
      if (!(target == null ? void 0 : target.channelId)) return void 0;
      return { opening: target.opening, done: noopDone };
    }, [target == null ? void 0 : target.channelId, target == null ? void 0 : target.opening, noopDone]);
    if (!target) return null;
    const rawAgent = (resolved == null ? void 0 : resolved.rawAgent) || null;
    const ActivityTabComponent = (resolved == null ? void 0 : resolved.ActivityTabComponent) || null;
    const displayName = (rawAgent == null ? void 0 : rawAgent.name) || target.name || target.agentKey || "Agente";
    const modelLabel = ((_a = rawAgent == null ? void 0 : rawAgent.config) == null ? void 0 : _a.model) ? `${((_b = rawAgent == null ? void 0 : rawAgent.config) == null ? void 0 : _b.provider) || "goose"} / ${rawAgent.config.model}` : "";
    const resetKey = `${(rawAgent == null ? void 0 : rawAgent.key) || target.agentKey || ""}:${target.channelId || ""}:${target.opening}`;
    return h(
      "div",
      {
        "data-nm-activity-drawer": "true",
        onClick: (e) => {
          if (e.target === e.currentTarget) onClose();
        },
        style: {
          position: "fixed",
          inset: 0,
          zIndex: 60,
          background: "rgba(0, 0, 0, 0.45)",
          display: "flex",
          justifyContent: "flex-end"
        }
      },
      h(
        "aside",
        {
          role: "complementary",
          "aria-label": `Atividade de ${displayName}`,
          style: {
            width: "min(560px, 95vw)",
            height: "100%",
            background: "var(--nm-card)",
            borderLeft: "1px solid var(--nm-border)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden"
          }
        },
        h(
          "style",
          null,
          `
            [data-nm-activity-body="true"] > div { min-height: 100%; }
            [data-nm-activity-body="true"] section[aria-label] {
              position: absolute;
              inset: 0;
              z-index: 5;
              display: flex;
              flex-direction: column;
              min-height: 0;
              height: 100%;
              overflow: hidden;
              background: var(--nm-card);
            }
          `
        ),
        h(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "12px 16px",
              borderBottom: "1px solid var(--nm-border)",
              flexShrink: 0
            }
          },
          (rawAgent == null ? void 0 : rawAgent.picture) ? h("img", {
            src: rawAgent.picture,
            alt: displayName,
            style: {
              width: "28px",
              height: "28px",
              objectFit: "contain",
              display: "block",
              flexShrink: 0
            }
          }) : h(
            "span",
            {
              style: {
                width: "28px",
                textAlign: "center",
                fontSize: "12px",
                fontWeight: 600,
                color: "var(--text-secondary, var(--nm-fg-secondary))",
                flexShrink: 0
              }
            },
            displayName.slice(0, 2).toUpperCase()
          ),
          h(
            "div",
            { style: { flex: 1, minWidth: 0 } },
            h("div", { style: { fontWeight: 600, fontSize: "13px", color: "var(--nm-fg)" } }, `Atividade de ${displayName}`),
            modelLabel && h("div", { style: { fontSize: "11px", color: "var(--nm-muted)" } }, modelLabel)
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              onClick: onClose,
              "aria-label": "Fechar atividade",
              style: { padding: "4px 9px", fontSize: "12px" }
            },
            "×"
          )
        ),
        h(
          "div",
          {
            "data-nm-activity-body": "true",
            style: {
              position: "relative",
              flex: 1,
              minHeight: 0,
              overflowY: "auto",
              padding: "14px 16px",
              display: "flex",
              flexDirection: "column"
            }
          },
          ActivityTabComponent && rawAgent ? h(
            ErrorBoundary,
            { resetKey },
            h(ActivityTabComponent, {
              key: `${rawAgent.key}:${target.channelId || ""}:${target.rootId || ""}`,
              agent: rawAgent,
              conversation,
              initialTranscript,
              close: onClose,
              save: noopSave
            })
          ) : h(
            "div",
            { className: "nm-surface", style: { padding: "14px", fontSize: "12px", color: "var(--nm-muted)" } },
            `Aba nativa de atividade indisponível para ${displayName} neste dispositivo.`
          )
        )
      )
    );
  };
}
function isFreeModel(modelId) {
  const low = String(modelId || "").toLowerCase();
  return low.includes(":free") || low.includes("-free") || low.endsWith("free");
}
function normalizeSlug(raw) {
  return String(raw || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function toUtcDateKey$1(ms) {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}
function addUtcDays(dateKey, deltaDays) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!m) return dateKey;
  const base = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return toUtcDateKey$1(base + deltaDays * 864e5);
}
const SHARED_USAGE_CACHE_TTL_MS = 5 * 60 * 1e3;
function readSharedPaginatedUsageCache(storage, startDate30d, todayDateKey, pageSize, maxPages, nowMs, ttlMs) {
  var _a, _b;
  if (!storage) return null;
  const collected = [];
  for (let page = 1; page <= maxPages; page++) {
    const key = `${NEXUSMIND_MCP_CACHE_PREFIX}usage_list_p${page}_${pageSize}_${startDate30d}_${todayDateKey}___`;
    let raw = null;
    try {
      raw = storage.getItem(key);
    } catch {
      return null;
    }
    if (!raw) {
      return page === 1 ? null : collected;
    }
    try {
      const env = JSON.parse(raw);
      const fetchedMs = Date.parse((env == null ? void 0 : env.fetched_at) || "");
      if (!Number.isFinite(fetchedMs) || Math.abs(nowMs - fetchedMs) > ttlMs) {
        return null;
      }
      const pageItems = Array.isArray((_a = env == null ? void 0 : env.data) == null ? void 0 : _a.items) ? env.data.items : [];
      collected.push(...pageItems);
      const totalPages = typeof ((_b = env == null ? void 0 : env.data) == null ? void 0 : _b.pages) === "number" ? env.data.pages : null;
      if (pageItems.length < pageSize || totalPages !== null && page >= totalPages) {
        break;
      }
    } catch {
      return null;
    }
  }
  return collected;
}
async function loadAgentUsage30dFromMcp(ctx, opts) {
  var _a;
  const tok = String(opts.token || "").trim();
  if (!tok || tok === "connected") return {};
  if (!shouldUseMcp(tok, opts.preferMcp)) return {};
  try {
    const nowMs = opts.nowMs ?? Date.now();
    const todayDateKey = toUtcDateKey$1(nowMs);
    const startDate30d = addUtcDays(todayDateKey, -29);
    const maxPages = opts.maxPages ?? 5;
    const pageSize = 100;
    const storage = opts.storage !== void 0 ? opts.storage : typeof localStorage !== "undefined" && localStorage ? localStorage : null;
    const cachedItems = readSharedPaginatedUsageCache(
      storage,
      startDate30d,
      todayDateKey,
      pageSize,
      maxPages,
      nowMs,
      opts.cacheTtlMs ?? SHARED_USAGE_CACHE_TTL_MS
    );
    if (cachedItems !== null) {
      return cachedItems.length > 0 ? buildAgentUsage30dMap(cachedItems) : {};
    }
    const mcp = createNexusMindMcpClient(ctx, {
      getToken: () => tok,
      storage,
      now: () => nowMs,
      userAgent: "BuzzDesktop/3.0"
    });
    const res = await mcp.fetchPaginatedUsageLogs({
      start_date: startDate30d,
      end_date: todayDateKey,
      maxPages,
      pageSize
    });
    const items = Array.isArray((_a = res.data) == null ? void 0 : _a.items) ? res.data.items : [];
    return items.length > 0 ? buildAgentUsage30dMap(items) : {};
  } catch {
    return {};
  }
}
function getAgentInitials(name) {
  const clean = String(name || "").trim();
  if (!clean) return "AG";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}
function formatAgentSpendPtBr(usd) {
  if (typeof usd !== "number" || !Number.isFinite(usd) || usd <= 0) return "—";
  return `US$ ${usd.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}
function formatAgentRequestsPtBr(requests) {
  if (typeof requests !== "number" || !Number.isFinite(requests) || requests <= 0) return "—";
  return Math.trunc(requests).toLocaleString("pt-BR");
}
function formatAgentRelativeUsage(iso, nowMs = Date.now()) {
  if (!iso) return "—";
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return "—";
  const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1e3));
  if (diffSec < 60) return "agora";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `há ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  return diffDays === 1 ? "há 1 dia" : `há ${diffDays} dias`;
}
function buildAgentUsage30dMap(logs) {
  const map = {};
  for (const entry of logs || []) {
    if (!entry || typeof entry !== "object") continue;
    const slug = extractAgentFromSessionId(entry.session_id);
    if (!slug || slug === UNATTRIBUTED_AGENT) continue;
    const key = normalizeSlug(slug);
    if (!key) continue;
    if (!map[key]) {
      map[key] = { cost30dUsd: 0, requests30d: 0, lastUsedAt: null };
    }
    const bucket = map[key];
    bucket.requests30d += 1;
    const costRaw = entry.actual_cost ?? entry.total_cost;
    const cost = typeof costRaw === "number" && Number.isFinite(costRaw) && costRaw > 0 ? costRaw : 0;
    bucket.cost30dUsd += cost;
    if (typeof entry.created_at === "string" && entry.created_at.trim()) {
      const ts = Date.parse(entry.created_at);
      const prevTs = bucket.lastUsedAt ? Date.parse(bucket.lastUsedAt) : NaN;
      if (Number.isFinite(ts) && (!Number.isFinite(prevTs) || ts > prevTs)) {
        bucket.lastUsedAt = entry.created_at;
      }
    }
  }
  return map;
}
function resolveAgentUsageMetric(agent, usageMap) {
  if (!usageMap || typeof usageMap !== "object") {
    return { cost30dUsd: 0, requests30d: 0, lastUsedAt: null };
  }
  const candidates = /* @__PURE__ */ new Set();
  const keyNorm = normalizeSlug(agent.key);
  const nameNorm = normalizeSlug(agent.name);
  if (agent.key) candidates.add(agent.key);
  if (keyNorm) candidates.add(keyNorm);
  if (nameNorm) candidates.add(nameNorm);
  for (const base of [keyNorm, nameNorm]) {
    if (!base) continue;
    if (base.startsWith("orgfy-")) candidates.add(base.slice("orgfy-".length));
    if (base.startsWith("agent-")) candidates.add(base.slice("agent-".length));
  }
  for (const cand of candidates) {
    const direct = usageMap[cand];
    if (direct) return direct;
  }
  for (const [slug, metric] of Object.entries(usageMap)) {
    const slugNorm = normalizeSlug(slug);
    if (slugNorm && candidates.has(slugNorm)) return metric;
  }
  return { cost30dUsd: 0, requests30d: 0, lastUsedAt: null };
}
function readBuzzAgents(ctx) {
  var _a, _b;
  try {
    const snap = ((_b = (_a = ctx == null ? void 0 : ctx.agents) == null ? void 0 : _a.snapshot) == null ? void 0 : _b.call(_a)) || {};
    const runningKeys = new Set(
      Array.isArray(snap.running) ? snap.running.map((a) => String((a == null ? void 0 : a.key) || "")) : []
    );
    const seen = /* @__PURE__ */ new Set();
    const list = [];
    for (const pool of [snap.agents, snap.running]) {
      if (!Array.isArray(pool)) continue;
      for (const raw of pool) {
        const key = String((raw == null ? void 0 : raw.key) || "").trim();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        const cfg = (raw == null ? void 0 : raw.config) && typeof raw.config === "object" ? raw.config : {};
        const name = String((raw == null ? void 0 : raw.name) || (cfg == null ? void 0 : cfg.name) || key).trim() || key;
        const picture = typeof (raw == null ? void 0 : raw.picture) === "string" && raw.picture.trim() ? raw.picture.trim() : void 0;
        list.push({
          key,
          pubkey: typeof (raw == null ? void 0 : raw.pubkey) === "string" ? raw.pubkey : void 0,
          name,
          picture,
          running: runningKeys.has(key) || (raw == null ? void 0 : raw.status) === "running",
          provider: String((cfg == null ? void 0 : cfg.provider) || "padrão"),
          model: String((cfg == null ? void 0 : cfg.model) || "padrão"),
          harness: String((cfg == null ? void 0 : cfg.harness) || "goose"),
          config: cfg
        });
      }
    }
    return list.sort((a, b) => {
      if (a.running !== b.running) return a.running ? -1 : 1;
      return a.name.localeCompare(b.name, "pt-BR");
    });
  } catch {
    return [];
  }
}
function createNexusMindAgentsTabComponent(ctx, groups) {
  const React = ctx.react;
  const h = React.createElement;
  const NexusAgentActivityDrawer = createNexusAgentActivityDrawer(ctx);
  return function NexusMindAgentsTab({
    models,
    disabledModels,
    modelTests,
    onNotify,
    vipPolicy,
    onToggleVipAgent,
    onFailoverAgent,
    agentUsageBySlug,
    renderModelMark,
    hostUI,
    nowMs
  }) {
    const [agents, setAgents] = React.useState(() => readBuzzAgents(ctx));
    const [search, setSearch] = React.useState("");
    const [filterOnlyFree, setFilterOnlyFree] = React.useState(false);
    const [savingKey, setSavingKey] = React.useState(null);
    const [draftModelByAgent, setDraftModelByAgent] = React.useState({});
    const [bestModelInfo, setBestModelInfo] = React.useState(null);
    const [activityTarget, setActivityTarget] = React.useState(null);
    const [unusedExpanded, setUnusedExpanded] = React.useState(false);
    const refreshAgents = React.useCallback(() => {
      setAgents(readBuzzAgents(ctx));
    }, []);
    React.useEffect(() => {
      refreshAgents();
      const agentsApi = ctx == null ? void 0 : ctx.agents;
      if (typeof (agentsApi == null ? void 0 : agentsApi.subscribe) === "function") {
        try {
          const unsub = agentsApi.subscribe(() => {
            refreshAgents();
          });
          return () => {
            if (typeof unsub === "function") unsub();
          };
        } catch {
        }
      }
      return void 0;
    }, [refreshAgents]);
    React.useEffect(() => {
      let active = true;
      loadGatewayUsageByModel(ctx).then((loaded) => {
        if (!active) return;
        const policy = loadSavedRoutingPolicy();
        const snap = buildModelRankingSnapshot({
          catalogModels: models,
          groups,
          usageByModel: loaded.byModel,
          usageSampleSize: loaded.sampleSize,
          liveProbes: modelTests,
          disabledModels,
          tier: "tier2_balanced",
          policy
        });
        const top = snap.bestByTier.tier2_balanced || snap.bestByTier.geral;
        if ((top == null ? void 0 : top.model) && (top == null ? void 0 : top.group)) {
          setBestModelInfo({ model: top.model, group: top.group });
        }
      }).catch(() => {
      });
      return () => {
        active = false;
      };
    }, [models, disabledModels, modelTests]);
    const effectiveUsageMap = agentUsageBySlug ?? {};
    const activeCatalogOptions = React.useMemo(() => {
      const disabledSet = new Set(disabledModels || []);
      const list = (models || []).filter((m) => (m == null ? void 0 : m.id) && !disabledSet.has(m.id)).map((m) => ({
        id: String(m.id),
        group: String(m.primaryGroup || Array.isArray(m.groups) && m.groups[0] || "nexusmind_openai")
      }));
      if (list.length > 0) return list;
      return Object.values(groups || {}).map((g) => ({ id: g.defaultModel, group: g.id }));
    }, [models, disabledModels]);
    const enrichedAgents = React.useMemo(() => {
      return agents.map((agent) => {
        const usage = resolveAgentUsageMetric(agent, effectiveUsageMap);
        const hasUsage = usage.cost30dUsd > 0 || usage.requests30d > 0 || Boolean(usage.lastUsedAt);
        return { agent, usage, hasUsage };
      }).sort((a, b) => {
        if (b.usage.cost30dUsd !== a.usage.cost30dUsd) {
          return b.usage.cost30dUsd - a.usage.cost30dUsd;
        }
        if (b.usage.requests30d !== a.usage.requests30d) {
          return b.usage.requests30d - a.usage.requests30d;
        }
        if (a.agent.running !== b.agent.running) {
          return a.agent.running ? -1 : 1;
        }
        return a.agent.name.localeCompare(b.agent.name, "pt-BR");
      });
    }, [agents, effectiveUsageMap]);
    const filteredEnriched = React.useMemo(() => {
      const q = search.trim().toLowerCase();
      return enrichedAgents.filter(({ agent }) => {
        if (filterOnlyFree && !isFreeModel(agent.model)) return false;
        if (q && !agent.name.toLowerCase().includes(q) && !agent.model.toLowerCase().includes(q) && !agent.provider.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      });
    }, [enrichedAgents, search, filterOnlyFree]);
    const usedAgents = React.useMemo(
      () => filteredEnriched.filter((item) => item.hasUsage),
      [filteredEnriched]
    );
    const unusedAgents = React.useMemo(
      () => filteredEnriched.filter((item) => !item.hasUsage),
      [filteredEnriched]
    );
    const hasAnyUsed = usedAgents.length > 0;
    const primaryRows = hasAnyUsed ? usedAgents : filteredEnriched;
    const collapsibleUnusedRows = hasAnyUsed ? unusedAgents : [];
    const showUnusedRows = unusedExpanded || search.trim().length > 0;
    const freeAgentsCount = React.useMemo(
      () => agents.filter((a) => isFreeModel(a.model)).length,
      [agents]
    );
    const runningCount = React.useMemo(
      () => agents.filter((a) => a.running).length,
      [agents]
    );
    const totalSpend30d = React.useMemo(
      () => enrichedAgents.reduce((acc, item) => acc + item.usage.cost30dUsd, 0),
      [enrichedAgents]
    );
    const ROUTER_TIER_OPTIONS = [
      { id: "tier/vip-iris", group: "nexusmind_router", label: "tier/vip-iris (VIP Iris, sticky retry)" },
      { id: "tier/diretoria", group: "nexusmind_router", label: "tier/diretoria (Diretoria e Conselho)" },
      { id: "tier/frontier", group: "nexusmind_router", label: "tier/frontier (Frontier / Arquitetura)" },
      { id: "tier/reasoning", group: "nexusmind_router", label: "tier/reasoning (Raciocínio / QA)" },
      { id: "tier/code", group: "nexusmind_router", label: "tier/code (Código / Dev)" },
      { id: "tier/fast", group: "nexusmind_router", label: "tier/fast (Rápido / PO / Ops)" }
    ];
    const resolveDefaultTierForAgent = (agentName) => {
      const low = String(agentName || "").toLowerCase();
      if (/\biris\b/.test(low)) return "tier/vip-iris";
      if (/(\bbento\b(?!\s*arquit)|conselho|board|\bcoo\b|\bceo\b|\bcfo\b|\bcto\b|\bcro\b|\bcpo\b|\bcgo\b|lara)/.test(low) && !/arquit/.test(low)) {
        return "tier/diretoria";
      }
      if (/(arquit|teo|vera|hugo|revis|\bqa\b|segur|secur)/.test(low)) return "tier/reasoning";
      if (/(\bpo\b|or[aá]culo|scout|cron|pesquisa|\bsol\b)/.test(low)) return "tier/fast";
      return "tier/code";
    };
    const resolveGroupForModel2 = (modelId) => {
      const low = String(modelId || "").toLowerCase();
      if (low.startsWith("tier/")) return "nexusmind_router";
      const found = activeCatalogOptions.find((o) => o.id === modelId);
      if (found) return found.group;
      if (low.includes("grok")) return "nexusmind_grok";
      if (low.includes("gemini") || low.includes("thinking")) return "nexusmind_antigravity";
      if (low.includes("claude")) return "nexusmind_anthropic";
      return "nexusmind_openai";
    };
    const [applyingAllTiers, setApplyingAllTiers] = React.useState(false);
    const handleApplyTiersToAll = async () => {
      const agentsApi = ctx == null ? void 0 : ctx.agents;
      if (typeof (agentsApi == null ? void 0 : agentsApi.save) !== "function") {
        onNotify({ type: "error", text: "API ctx.agents.save() indisponível neste runtime." });
        return;
      }
      setApplyingAllTiers(true);
      let updated = 0;
      try {
        const currentList = readBuzzAgents(ctx);
        for (const ag of currentList) {
          const targetTier = resolveDefaultTierForAgent(ag.name);
          const alreadyOnTier = ag.provider.toLowerCase() === "nexusmind_router" && ag.model.toLowerCase() === targetTier;
          if (alreadyOnTier) continue;
          const nextCfg = {
            ...ag.config && typeof ag.config === "object" ? ag.config : {},
            provider: "nexusmind_router",
            model: targetTier
          };
          try {
            await agentsApi.save(ag.key, { config: nextCfg });
            updated += 1;
          } catch {
          }
        }
        refreshAgents();
        onNotify({
          type: "success",
          text: updated > 0 ? `${updated} agente(s) migrado(s) para nexusmind_router / tier/* com sucesso.` : "Todos os agentes já estão padronizados no Roteador Local (tier/*)."
        });
      } finally {
        setApplyingAllTiers(false);
      }
    };
    const handleSaveAgentModel = async (agent, targetModel, targetGroup) => {
      var _a, _b;
      const agentsApi = ctx == null ? void 0 : ctx.agents;
      if (typeof (agentsApi == null ? void 0 : agentsApi.save) !== "function") {
        onNotify({ type: "error", text: "API ctx.agents.save() indisponível neste runtime." });
        return;
      }
      const providerId = targetGroup || resolveGroupForModel2(targetModel);
      setSavingKey(agent.key);
      try {
        const fresh = readBuzzAgents(ctx).find((a) => a.key === agent.key) || agent;
        const nextCfg = {
          ...fresh.config && typeof fresh.config === "object" ? fresh.config : {},
          provider: providerId,
          model: targetModel
        };
        await agentsApi.save(agent.key, { config: nextCfg });
        refreshAgents();
        onNotify({
          type: "success",
          text: `${agent.name} atualizado para ${targetModel} (${providerId.replace("nexusmind_", "")}).`
        });
        try {
          (_b = (_a = ctx == null ? void 0 : ctx.notifications) == null ? void 0 : _a.notify) == null ? void 0 : _b.call(_a, {
            title: "NexusMind Gateway",
            body: `${agent.name} → ${targetModel}`
          });
        } catch {
        }
      } catch (err) {
        onNotify({
          type: "error",
          text: `Falha ao atualizar ${agent.name}: ${(err == null ? void 0 : err.message) || err}`
        });
      } finally {
        setSavingKey(null);
      }
    };
    const handleOpenOrgfyFactory = () => {
      var _a, _b;
      try {
        (_b = (_a = ctx == null ? void 0 : ctx.navigation) == null ? void 0 : _a.open) == null ? void 0 : _b.call(_a, {
          version: 1,
          kind: "page",
          pluginId: "digital.cortexx.orgfy",
          pageId: "orgfy"
        });
      } catch {
      }
    };
    const renderAgentRow = (item) => {
      const { agent, usage } = item;
      const isSaving = savingKey === agent.key;
      const agentIsFree = isFreeModel(agent.model);
      const selectedDraft = draftModelByAgent[agent.key] ?? agent.model;
      const hasPendingChange = Boolean(selectedDraft && selectedDraft !== agent.model);
      const isVip = Boolean(vipPolicy && isVipAgent(agent.name, vipPolicy));
      const canUseTop1 = Boolean(
        bestModelInfo && !isVip && agent.model !== bestModelInfo.model
      );
      const modelMark = typeof renderModelMark === "function" ? renderModelMark(agent.model, agent.provider) : renderBrandIcon(React, {
        model: agent.model,
        groupId: agent.provider,
        size: 16,
        hostUI
      });
      return h(
        "tr",
        { key: agent.key, "data-agent-row": agent.key },
        // Agente: avatar direto sem caixa/fundo/borda/border-radius + nome + estado LED
        h(
          "td",
          null,
          h(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "10px", minWidth: 0 } },
            agent.picture ? h("img", {
              src: agent.picture,
              alt: agent.name,
              "data-agent-avatar": "image",
              style: {
                width: "30px",
                height: "30px",
                objectFit: "contain",
                display: "block",
                flexShrink: 0
              }
            }) : h(
              "span",
              {
                "data-agent-avatar": "initials",
                "aria-hidden": "true",
                style: {
                  width: "30px",
                  display: "inline-block",
                  textAlign: "center",
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "var(--text-secondary, var(--nm-fg-secondary))",
                  flexShrink: 0
                }
              },
              getAgentInitials(agent.name)
            ),
            h(
              "div",
              { style: { minWidth: 0 } },
              h(
                "div",
                { style: { display: "flex", alignItems: "center", gap: "6px" } },
                h("span", { style: { fontWeight: 600, color: "var(--text-primary, var(--nm-fg))" } }, agent.name),
                isVip && h("span", { className: "nm-pill", "data-tone": "warn", style: { fontSize: "10px", padding: "1px 6px" } }, "VIP")
              ),
              h(
                "div",
                {
                  style: {
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    fontSize: "11.5px",
                    color: "var(--text-secondary, var(--nm-muted))"
                  }
                },
                h("span", {
                  "data-agent-led": agent.running ? "online" : "inactive",
                  style: {
                    width: "6px",
                    height: "6px",
                    borderRadius: "50%",
                    backgroundColor: agent.running ? "var(--nm-ok)" : "var(--nm-muted)",
                    flexShrink: 0
                  }
                }),
                agent.running ? "Online" : "Inativo"
              )
            )
          )
        ),
        // Modelo atual com BrandIcon 16 px antes do nome do modelo
        h(
          "td",
          { style: { fontSize: "12.5px", color: "var(--text-primary, var(--nm-fg))" } },
          h(
            "div",
            { style: { display: "inline-flex", alignItems: "center", gap: "6px", flexWrap: "nowrap" } },
            modelMark ? h("span", { "data-agent-model-mark": "true", style: { display: "inline-flex", alignItems: "center" } }, modelMark) : null,
            h("span", null, agent.model),
            agentIsFree && h(
              "span",
              {
                className: "nm-pill",
                "data-tone": "warn",
                style: { fontSize: "10px", padding: "1px 6px" }
              },
              "Grátis"
            )
          )
        ),
        // Gasto 30 d em US$ pt-BR
        h(
          "td",
          {
            className: "nm-num",
            "data-agent-spend": agent.key,
            style: {
              fontSize: "12.5px",
              fontWeight: usage.cost30dUsd > 0 ? 600 : 400,
              color: usage.cost30dUsd > 0 ? "var(--text-primary, var(--nm-fg))" : "var(--text-tertiary, var(--nm-muted))",
              whiteSpace: "nowrap"
            }
          },
          formatAgentSpendPtBr(usage.cost30dUsd)
        ),
        // Requisições 30 d
        h(
          "td",
          {
            className: "nm-num",
            "data-agent-requests": agent.key,
            style: {
              fontSize: "12.5px",
              color: usage.requests30d > 0 ? "var(--text-secondary, var(--nm-fg-secondary))" : "var(--text-tertiary, var(--nm-muted))",
              whiteSpace: "nowrap"
            }
          },
          formatAgentRequestsPtBr(usage.requests30d)
        ),
        // Último uso relativo
        h(
          "td",
          {
            className: "nm-num",
            "data-agent-last-used": agent.key,
            style: {
              fontSize: "12px",
              color: "var(--text-secondary, var(--nm-muted))",
              whiteSpace: "nowrap"
            }
          },
          formatAgentRelativeUsage(usage.lastUsedAt, nowMs)
        ),
        // Select para trocar modelo
        h(
          "td",
          null,
          h(
            "select",
            {
              className: "nm-select",
              "data-agent-model-select": agent.key,
              "aria-label": `Modelo de ${agent.name}`,
              value: selectedDraft,
              onChange: (e) => setDraftModelByAgent((prev) => ({ ...prev, [agent.key]: e.target.value })),
              style: { fontSize: "12px", maxWidth: "200px" }
            },
            !ROUTER_TIER_OPTIONS.some((o) => o.id === agent.model) && !activeCatalogOptions.some((o) => o.id === agent.model) && h("option", { key: "__current", value: agent.model }, agent.model),
            h(
              "optgroup",
              { key: "__tiers", label: "Roteador local (auto-fallback)" },
              ROUTER_TIER_OPTIONS.map(
                (opt) => h("option", { key: opt.id, value: opt.id }, opt.label)
              )
            ),
            h(
              "optgroup",
              { key: "__models", label: "Modelos diretos (catálogo)" },
              activeCatalogOptions.slice(0, 80).map(
                (opt) => h(
                  "option",
                  { key: opt.id, value: opt.id },
                  `${opt.id} (${opt.group.replace("nexusmind_", "")})`
                )
              )
            )
          )
        ),
        // Ações visíveis em ícones IconAction (16 px com aria-label e dica) + Salvar condicional
        h(
          "td",
          { style: { whiteSpace: "nowrap" } },
          h(
            "div",
            { className: "nm-icon-action-bar", "data-agent-actions": agent.key },
            hasPendingChange && h(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "primary",
                "data-agent-save": agent.key,
                onClick: () => handleSaveAgentModel(agent, selectedDraft),
                disabled: isSaving,
                style: { padding: "4px 10px", fontSize: "11.5px" }
              },
              isSaving ? "Salvando..." : "Salvar"
            ),
            renderIconAction(React, {
              kind: "test",
              "aria-label": `Atividade de ${agent.name}`,
              title: `Atividade — ver histórico de ${agent.name}`,
              hostUI,
              onClick: () => {
                setActivityTarget({
                  agentKey: agent.key,
                  pubkey: agent.pubkey,
                  name: agent.name,
                  opening: Date.now()
                });
              },
              dataAttrs: {
                "data-agent-action": "activity",
                "data-agent-key": agent.key
              }
            }),
            onToggleVipAgent && vipPolicy && renderIconAction(React, {
              kind: "vip",
              "aria-label": isVip ? `Remover proteção VIP de ${agent.name}` : `Proteger ${agent.name} como VIP`,
              title: isVip ? "VIP ativo — protegido contra troca automática" : "Proteger como agente VIP",
              active: isVip,
              hostUI,
              onClick: () => onToggleVipAgent(agent.name),
              dataAttrs: {
                "data-agent-action": "vip",
                "data-agent-key": agent.key
              }
            }),
            onFailoverAgent && renderIconAction(React, {
              kind: "power",
              "aria-label": `Failover de ${agent.name}`,
              title: `Failover — trocar modelo de ${agent.name} respeitando isolamento VIP`,
              disabled: isSaving,
              busy: isSaving,
              hostUI,
              onClick: async () => {
                setSavingKey(agent.key);
                try {
                  await onFailoverAgent(agent.key);
                  refreshAgents();
                } finally {
                  setSavingKey(null);
                }
              },
              dataAttrs: {
                "data-agent-action": "failover",
                "data-agent-key": agent.key
              }
            }),
            canUseTop1 && renderIconAction(React, {
              kind: "qualify",
              "aria-label": `Usar modelo #1 em ${agent.name}`,
              title: `Usar #1 (${bestModelInfo.model})`,
              disabled: isSaving,
              busy: isSaving,
              hostUI,
              onClick: () => handleSaveAgentModel(agent, bestModelInfo.model, bestModelInfo.group),
              dataAttrs: {
                "data-agent-action": "use-top1",
                "data-agent-key": agent.key
              }
            })
          )
        )
      );
    };
    const TABLE_COLUMNS = [
      "Agente",
      "Modelo atual",
      "Gasto 30 d",
      "Requisições",
      "Último uso",
      "Trocar modelo",
      "Ações"
    ];
    return h(
      "div",
      { "data-agents-tab": "true", style: { display: "flex", flexDirection: "column", gap: "14px" } },
      h("style", { "data-nm-agents-icon-actions": "true" }, ICON_ACTION_CSS),
      // 1. Barra de Resumo & Filtros
      h(
        "div",
        {
          className: "nm-card-pad",
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px",
            padding: "12px 16px",
            fontSize: "12.5px"
          }
        },
        h(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap", color: "var(--text-secondary, var(--nm-fg-secondary))" } },
          h(
            "span",
            { className: "nm-num" },
            "Agentes: ",
            h("strong", { style: { color: "var(--text-primary, var(--nm-fg))" } }, `${agents.length}`)
          ),
          h(
            "span",
            { className: "nm-pill", "data-tone": "ok" },
            `${runningCount} online`
          ),
          totalSpend30d > 0 ? h(
            "span",
            { className: "nm-num", style: { color: "var(--text-secondary, var(--nm-fg-secondary))" } },
            "Gasto 30 d: ",
            h("strong", { style: { color: "var(--text-primary, var(--nm-fg))" } }, formatAgentSpendPtBr(totalSpend30d))
          ) : agents.length > 0 && h(
            "span",
            { "data-agents-empty-usage": "true", style: { color: "var(--text-secondary, var(--nm-muted))" } },
            "Sem uso nos últimos 30 dias"
          ),
          freeAgentsCount > 0 && h(
            "span",
            { className: "nm-pill", "data-tone": "warn" },
            `${freeAgentsCount} usando :free`
          ),
          bestModelInfo && h(
            "span",
            { className: "nm-pill", "data-tone": "accent" },
            `#1 ${bestModelInfo.model}`
          )
        ),
        h(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          h("input", {
            type: "text",
            className: "nm-input",
            placeholder: "Buscar agente ou modelo",
            "aria-label": "Buscar agente ou modelo",
            value: search,
            onChange: (e) => setSearch(e.target.value),
            style: { width: "185px", fontSize: "12px" }
          }),
          freeAgentsCount > 0 && h(
            "label",
            {
              style: {
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                fontSize: "11.5px",
                color: filterOnlyFree ? "var(--nm-warn)" : "var(--nm-muted)",
                cursor: "pointer"
              }
            },
            h("input", {
              type: "checkbox",
              className: "nm-check",
              checked: filterOnlyFree,
              onChange: (e) => setFilterOnlyFree(Boolean(e.target.checked))
            }),
            "Só :free"
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "primary",
              disabled: applyingAllTiers,
              onClick: handleApplyTiersToAll,
              title: "Padroniza todos os agentes no Roteador Local (nexusmind_router / tier/*)",
              style: { padding: "5px 10px", fontSize: "12px" }
            },
            applyingAllTiers ? "Aplicando tiers..." : "Aplicar tiers em todos"
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              onClick: refreshAgents,
              style: { padding: "5px 10px", fontSize: "12px" }
            },
            "Atualizar"
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "soft",
              onClick: handleOpenOrgfyFactory,
              title: "Abrir OrgFy Factory via navegação nativa do Buzz",
              style: { padding: "5px 10px", fontSize: "12px" }
            },
            "OrgFy Factory ↗"
          )
        )
      ),
      // 2. Tabela principal de agentes (ordenados por gasto 30 d)
      h(
        "div",
        { className: "nm-card", style: { overflowX: "auto" } },
        h(
          "table",
          { className: "nm-table" },
          h(
            "thead",
            null,
            h(
              "tr",
              null,
              TABLE_COLUMNS.map((col) => h("th", { key: col }, col))
            )
          ),
          h(
            "tbody",
            null,
            primaryRows.length === 0 ? h(
              "tr",
              null,
              h(
                "td",
                { colSpan: TABLE_COLUMNS.length, style: { padding: "24px", textAlign: "center", color: "var(--nm-muted)" } },
                agents.length === 0 ? "Nenhum agente retornado por ctx.agents.snapshot()." : "Nenhum agente corresponde ao filtro atual."
              )
            ) : primaryRows.map(renderAgentRow)
          )
        ),
        // 3. Agentes sem uso nos últimos 30 dias (recolhido por padrão)
        collapsibleUnusedRows.length > 0 && h(
          "div",
          {
            "data-agents-unused-group": "true",
            style: {
              borderTop: "1px solid var(--border-primary, var(--nm-border))"
            }
          },
          h(
            "button",
            {
              type: "button",
              "data-agents-unused-toggle": "true",
              "aria-expanded": showUnusedRows ? "true" : "false",
              onClick: () => setUnusedExpanded((prev) => !prev),
              style: {
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "11px 16px",
                border: "none",
                backgroundColor: "transparent",
                color: "var(--text-secondary, var(--nm-fg-secondary))",
                fontSize: "12.5px",
                fontWeight: 500,
                cursor: "pointer",
                textAlign: "left"
              }
            },
            h(
              "span",
              { className: "nm-num" },
              `Sem uso nos últimos 30 dias (${collapsibleUnusedRows.length})`
            ),
            h(
              "span",
              { style: { color: "var(--affordance-accent-prominent, var(--nm-primary-text))", fontWeight: 600 } },
              showUnusedRows ? "Ocultar" : "Mostrar"
            )
          ),
          showUnusedRows && h(
            "table",
            { className: "nm-table", "data-agents-unused-table": "true" },
            h("tbody", null, collapsibleUnusedRows.map(renderAgentRow))
          )
        )
      ),
      h(NexusAgentActivityDrawer, {
        target: activityTarget,
        onClose: () => setActivityTarget(null)
      })
    );
  };
}
function formatFailoverErrorDisplay(ev) {
  const rawText = ev.errorCause || ev.reason || "";
  const status = extractHttpStatusFromText(rawText, ev.httpStatus);
  const detail = ev.errorCause ? ev.errorCause : formatTelemetryErrorCause(ev.errorKind, ev.reason, status);
  if (ev.errorKind !== "unknown" && ev.errorKind !== "ok") {
    return {
      badge: status ? `HTTP ${status} · ${ev.errorKind}` : ev.errorKind,
      detail
    };
  }
  if (status) {
    return {
      badge: `HTTP ${status}`,
      detail
    };
  }
  if (/manual/i.test(rawText)) {
    return {
      badge: "manual",
      detail
    };
  }
  return {
    badge: "erro",
    detail
  };
}
const DEFAULT_AUTOPILOT_CONFIG = {
  enabled: true,
  wakeOnFailover: true,
  notifyOnFailover: true,
  benchIntervalMin: 30,
  pollIntervalSec: 12
};
const QUARANTINE_TTL_MS = {
  ok: 0,
  weekly_limit: 60 * 60 * 1e3,
  not_found: 120 * 60 * 1e3,
  auth_error: 120 * 60 * 1e3,
  malformed_tool: 30 * 60 * 1e3,
  stream_cut: 10 * 60 * 1e3,
  rate_limit: 10 * 60 * 1e3,
  server_error: 10 * 60 * 1e3,
  timeout: 5 * 60 * 1e3,
  unknown: 10 * 60 * 1e3
};
const LOCAL_STORAGE_QUARANTINE_KEY = "nexusmind_quarantine_v1";
const LOCAL_STORAGE_FAILOVER_LOG_KEY = "nexusmind_failover_log_v1";
const LOCAL_STORAGE_AUTOPILOT_KEY = "nexusmind_autopilot_cfg_v1";
const SHARED_FAILOVER_LOG_PATH = "/Users/heltonfraga/.buzz/.scratch/nexusmind-failover-log.json";
function loadAutopilotConfig() {
  var _a, _b;
  try {
    const raw = (_b = (_a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _a.getItem) == null ? void 0 : _b.call(_a, LOCAL_STORAGE_AUTOPILOT_KEY);
    if (!raw) return { ...DEFAULT_AUTOPILOT_CONFIG };
    const p = JSON.parse(raw);
    return {
      enabled: (p == null ? void 0 : p.enabled) !== false,
      wakeOnFailover: (p == null ? void 0 : p.wakeOnFailover) !== false,
      notifyOnFailover: (p == null ? void 0 : p.notifyOnFailover) !== false,
      benchIntervalMin: Math.max(5, Math.min(240, Number((p == null ? void 0 : p.benchIntervalMin) || 30))),
      pollIntervalSec: Math.max(5, Math.min(120, Number((p == null ? void 0 : p.pollIntervalSec) || 12)))
    };
  } catch {
    return { ...DEFAULT_AUTOPILOT_CONFIG };
  }
}
function saveAutopilotConfig(cfg) {
  var _a, _b;
  try {
    (_b = (_a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _a.setItem) == null ? void 0 : _b.call(_a, LOCAL_STORAGE_AUTOPILOT_KEY, JSON.stringify(cfg));
  } catch {
  }
}
function loadQuarantines(nowMs = Date.now()) {
  var _a, _b;
  try {
    const raw = (_b = (_a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _a.getItem) == null ? void 0 : _b.call(_a, LOCAL_STORAGE_QUARANTINE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const active = {};
    for (const [model, entry] of Object.entries(parsed)) {
      const exp = Date.parse((entry == null ? void 0 : entry.expiresAt) || "");
      if (Number.isFinite(exp) && exp > nowMs) {
        active[model] = entry;
      }
    }
    return active;
  } catch {
    return {};
  }
}
function saveQuarantines(map) {
  var _a, _b;
  try {
    (_b = (_a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _a.setItem) == null ? void 0 : _b.call(_a, LOCAL_STORAGE_QUARANTINE_KEY, JSON.stringify(map));
  } catch {
  }
}
function quarantineModel(model, group, errorText, httpStatus, agentName, nowMs = Date.now()) {
  const errorKind = classifyGatewayError(errorText, httpStatus);
  const ttl = QUARANTINE_TTL_MS[errorKind] || QUARANTINE_TTL_MS.unknown;
  const current = loadQuarantines(nowMs);
  const prev = current[model];
  const entry = {
    model,
    group,
    reason: String(errorText || errorKind).slice(0, 180),
    errorKind,
    quarantinedAt: new Date(nowMs).toISOString(),
    expiresAt: new Date(nowMs + ttl).toISOString(),
    hitCount: ((prev == null ? void 0 : prev.hitCount) || 0) + 1,
    lastAgent: agentName || (prev == null ? void 0 : prev.lastAgent)
  };
  current[model] = entry;
  saveQuarantines(current);
  return entry;
}
function releaseQuarantine(model) {
  if (!model) {
    saveQuarantines({});
    return {};
  }
  const current = loadQuarantines();
  delete current[model];
  saveQuarantines(current);
  return current;
}
function loadFailoverLog() {
  var _a, _b;
  try {
    const raw = (_b = (_a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _a.getItem) == null ? void 0 : _b.call(_a, LOCAL_STORAGE_FAILOVER_LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
async function appendFailoverLog(ctx, evt) {
  var _a, _b;
  const prev = loadFailoverLog();
  const next = [evt, ...prev].slice(0, 60);
  try {
    (_b = (_a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _a.setItem) == null ? void 0 : _b.call(_a, LOCAL_STORAGE_FAILOVER_LOG_KEY, JSON.stringify(next));
  } catch {
  }
  const host = ctx == null ? void 0 : ctx.host;
  if (typeof (host == null ? void 0 : host.writeFile) === "function") {
    try {
      await host.writeFile(
        SHARED_FAILOVER_LOG_PATH,
        JSON.stringify({ updatedAt: (/* @__PURE__ */ new Date()).toISOString(), events: next }, null, 2)
      );
    } catch {
    }
  }
  return next;
}
function pickFailoverCandidate(input) {
  var _a, _b, _c, _d, _e;
  const vipPolicy = input.vipPolicy || loadVipPolicy();
  const qualityBench = input.qualityBench || loadSavedQualityBench();
  const quarantines = input.quarantines || loadQuarantines();
  const disabledModels = input.disabledModels || [];
  const vip = isVipAgent(input.agentName, vipPolicy);
  const currentLower = String(input.currentModel || "").trim().toLowerCase();
  const isQuarantined = (m) => Boolean(quarantines[m]);
  const isBrokenInBench = (m) => {
    const q = qualityBench[m];
    return Boolean(q && !q.online);
  };
  if (vip) {
    const vipPool = Array.from(
      /* @__PURE__ */ new Set([...vipPolicy.vipFallbackChain || [], ...vipPolicy.vipModels || []])
    );
    const viableVip = vipPool.filter((m) => {
      if (!m || isUnsupportedAgentModel(m)) return false;
      if (m.toLowerCase() === currentLower) return false;
      const grp = inferCanonicalGroupForModel(m, input.groups);
      const mode = getModelAccessMode(m, grp == null ? void 0 : grp.id, vipPolicy, disabledModels);
      if (mode === "blocked") return false;
      if (isQuarantined(m) || isBrokenInBench(m)) return false;
      return true;
    });
    const sortVipCandidates = (list) => list.sort((a, b) => {
      const qa = qualityBench[a];
      const qb = qualityBench[b];
      const sa = ((qa == null ? void 0 : qa.toolCallOk) ? 50 : 0) + ((qa == null ? void 0 : qa.qualityScore) ?? 0);
      const sb = ((qb == null ? void 0 : qb.toolCallOk) ? 50 : 0) + ((qb == null ? void 0 : qb.qualityScore) ?? 0);
      return sb - sa;
    });
    const paidVip = viableVip.filter((m) => !isFreeModel$1(m));
    if (paidVip.length > 0) {
      sortVipCandidates(paidVip);
      const chosen = paidVip[0];
      const grp = inferCanonicalGroupForModel(chosen, input.groups);
      return {
        ok: true,
        isVip: true,
        model: chosen,
        group: (grp == null ? void 0 : grp.id) || "nexusmind_anthropic",
        score: ((_a = qualityBench[chosen]) == null ? void 0 : _a.qualityScore) ?? 95,
        reason: `Failover VIP pago para ${input.agentName}: ${chosen} (${(grp == null ? void 0 : grp.id) || "vip"}).`
      };
    }
    const paidRanking = (((_b = input.rankingSnapshot) == null ? void 0 : _b.models) || []).filter((r) => {
      var _a2;
      const mid = String((r == null ? void 0 : r.model) || "").trim();
      if (!mid || mid.toLowerCase() === currentLower || isUnsupportedAgentModel(mid) || isFreeModel$1(mid)) return false;
      if (r.isDisabled || r.online === false || isQuarantined(mid) || isBrokenInBench(mid)) return false;
      const grp = r.group || ((_a2 = inferCanonicalGroupForModel(mid, input.groups)) == null ? void 0 : _a2.id);
      if (getModelAccessMode(mid, grp, vipPolicy, disabledModels) === "blocked") return false;
      const q = qualityBench[mid];
      const evalOk = Boolean(r.evalApproved === true || r.toolCallOk === true || q && q.online && q.toolCallOk === true);
      if (!evalOk) return false;
      return true;
    }).sort((a, b) => (b.score || 0) - (a.score || 0));
    if (paidRanking.length > 0) {
      const chosen = paidRanking[0];
      return {
        ok: true,
        isVip: true,
        model: chosen.model,
        group: chosen.group || ((_c = inferCanonicalGroupForModel(chosen.model, input.groups)) == null ? void 0 : _c.id) || "nexusmind_openai",
        score: chosen.score ?? 90,
        reason: `Failover VIP (pago alternativo) para ${input.agentName}: ${chosen.model}.`
      };
    }
    if (viableVip.length > 0) {
      sortVipCandidates(viableVip);
      const chosen = viableVip[0];
      const grp = inferCanonicalGroupForModel(chosen, input.groups);
      return {
        ok: true,
        isVip: true,
        model: chosen,
        group: (grp == null ? void 0 : grp.id) || "nexusmind_openai",
        score: ((_d = qualityBench[chosen]) == null ? void 0 : _d.qualityScore) ?? 70,
        reason: `Failover VIP de contingência (0 pagos disponíveis) para ${input.agentName}: ${chosen}.`
      };
    }
    return {
      ok: false,
      isVip: true,
      model: null,
      group: null,
      score: null,
      reason: `Nenhum modelo VIP pago saudável disponível para ${input.agentName} (proteção anti-downgrade ativa).`
    };
  }
  const candidates = [];
  const seen = /* @__PURE__ */ new Set();
  const pushCandidate = (modelId, groupId, baseScore, rowEvalApproved) => {
    var _a2;
    const clean = String(modelId || "").trim();
    if (!clean || seen.has(clean.toLowerCase()) || clean.toLowerCase() === currentLower) return;
    if (isUnsupportedAgentModel(clean)) return;
    seen.add(clean.toLowerCase());
    const resolvedGroup = groupId || ((_a2 = inferCanonicalGroupForModel(clean, input.groups)) == null ? void 0 : _a2.id) || "nexusmind_openai";
    const mode = getModelAccessMode(clean, resolvedGroup, vipPolicy, disabledModels);
    if (mode !== "auto") return;
    if (isQuarantined(clean) || isBrokenInBench(clean)) return;
    const q = qualityBench[clean];
    const evalApproved = Boolean(rowEvalApproved === true || q && q.online && q.toolCallOk === true);
    if (q && q.toolCallOk === false) return;
    const toolBonus = evalApproved ? 40 : 0;
    const qualityBlend = q ? q.qualityScore * 0.65 + baseScore * 0.35 : baseScore;
    candidates.push({
      model: clean,
      group: resolvedGroup,
      score: Number((qualityBlend + toolBonus).toFixed(1)),
      toolCallOk: q ? q.toolCallOk : evalApproved ? true : null,
      evalApproved
    });
  };
  for (const row of ((_e = input.rankingSnapshot) == null ? void 0 : _e.models) || []) {
    if (row.isDisabled || row.online === false) continue;
    pushCandidate(row.model, row.group, row.score, Boolean(row.evalApproved ?? row.toolCallOk));
  }
  const hasAnyEvalApproved = candidates.some((c) => c.evalApproved);
  if (!hasAnyEvalApproved) {
    for (const grp of Object.values(input.groups)) {
      if (grp == null ? void 0 : grp.defaultModel) {
        pushCandidate(grp.defaultModel, grp.id, 65, false);
      }
    }
  }
  const finalPool = hasAnyEvalApproved ? candidates.filter((c) => c.evalApproved) : candidates;
  finalPool.sort((a, b) => {
    if (a.evalApproved !== b.evalApproved) return a.evalApproved ? -1 : 1;
    if (a.toolCallOk === true !== (b.toolCallOk === true)) return a.toolCallOk === true ? -1 : 1;
    return b.score - a.score;
  });
  const winner = finalPool[0];
  if (!winner) {
    return {
      ok: false,
      isVip: false,
      model: null,
      group: null,
      score: null,
      reason: `Nenhum modelo 'auto' aprovado no Eval e fora de quarentena disponível para ${input.agentName}.`
    };
  }
  return {
    ok: true,
    isVip: false,
    model: winner.model,
    group: winner.group,
    score: winner.score,
    reason: `Failover Eval-First para ${input.agentName}: ${winner.model} (${winner.group}, score ${winner.score}${winner.evalApproved ? " · Eval ✓" : ""}).`
  };
}
async function refineCandidateWithDecisionApi(ctx, agentName, isVip, primary, rankingSnapshot) {
  if (!primary.ok || !primary.model) return primary;
  const decisionsApi = ctx == null ? void 0 : ctx.decisions;
  if (typeof (decisionsApi == null ? void 0 : decisionsApi.decide) !== "function") return primary;
  const pool = ((rankingSnapshot == null ? void 0 : rankingSnapshot.models) || []).filter((r) => !r.isDisabled && r.online !== false && (r.evalApproved === true || r.toolCallOk === true)).filter((r) => isVip ? r.accessMode !== "blocked" : r.accessMode === "auto" || !r.autoAssignBlocked).slice(0, 3);
  if (pool.length < 2) return primary;
  try {
    const res = await decisionsApi.decide({
      question: `Entre estes modelos já aprovados no Eval, qual escolher para o failover do agente ${agentName} (${isVip ? "VIP/Estratégico" : "Execução"})?`,
      options: pool.map((c) => `${c.model} (${c.group}, evalScore=${c.score}, lat=${c.pingLatencyMs ?? "?"}ms)`)
    });
    const pickedText = String((res == null ? void 0 : res.choice) || (res == null ? void 0 : res.decision) || (res == null ? void 0 : res.option) || "").toLowerCase();
    const match = pool.find((c) => pickedText.includes(String(c.model || "").toLowerCase()));
    if (match && match.model !== primary.model) {
      return {
        ...primary,
        model: match.model,
        group: match.group,
        score: match.score,
        reason: `${primary.reason} [Decision API → ${match.model}]`
      };
    }
  } catch {
  }
  return primary;
}
async function executeAgentFailover(ctx, groups, params) {
  var _a, _b, _c, _d, _e;
  const agentsApi = ctx == null ? void 0 : ctx.agents;
  const snap = ((_a = agentsApi == null ? void 0 : agentsApi.snapshot) == null ? void 0 : _a.call(agentsApi)) || {};
  const allAgents = [...snap.running || [], ...snap.agents || []];
  const q = String(params.agentKeyOrName || "").trim().toLowerCase();
  const target = allAgents.find(
    (a) => String((a == null ? void 0 : a.key) || "").toLowerCase() === q || String((a == null ? void 0 : a.name) || "").toLowerCase() === q || String((a == null ? void 0 : a.name) || "").toLowerCase().includes(q)
  );
  const agentName = (target == null ? void 0 : target.name) || params.agentKeyOrName;
  const agentKey = (target == null ? void 0 : target.key) || params.agentKeyOrName;
  const fromModel = ((_b = target == null ? void 0 : target.config) == null ? void 0 : _b.model) || null;
  const fromGroup = ((_c = target == null ? void 0 : target.config) == null ? void 0 : _c.provider) || ((_d = inferCanonicalGroupForModel(fromModel || "", groups)) == null ? void 0 : _d.id) || "nexusmind_openai";
  const vipPolicy = params.vipPolicy || loadVipPolicy();
  const vip = isVipAgent(agentName, vipPolicy);
  const resolvedHttpStatus = extractHttpStatusFromText(params.errorText, params.httpStatus);
  const errorKind = params.errorText ? classifyGatewayError(params.errorText, resolvedHttpStatus) : "unknown";
  const errorCause = formatTelemetryErrorCause(
    errorKind,
    params.errorText || "Failover acionado manualmente",
    resolvedHttpStatus
  );
  if (String(fromGroup).toLowerCase() === "nexusmind_router" || String(fromModel || "").toLowerCase().startsWith("tier/")) {
    const protectedEvt = {
      id: `fo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      agentKey,
      agentName,
      isVip: vip,
      fromModel,
      toModel: fromModel,
      toGroup: "nexusmind_router",
      reason: params.errorText || "Roteador local ativo",
      httpStatus: resolvedHttpStatus,
      errorKind,
      errorCause,
      trigger: params.trigger,
      applied: false,
      wokeAgent: false,
      note: `${agentName} já está protegido pelo Roteador Local (nexusmind_router/${fromModel}); failover tratado in-flight.`
    };
    await appendFailoverLog(ctx, protectedEvt);
    return protectedEvt;
  }
  if (fromModel && params.errorText) {
    quarantineModel(fromModel, fromGroup, params.errorText, params.httpStatus, agentName);
  }
  let pick = pickFailoverCandidate({
    agentName,
    currentModel: fromModel,
    rankingSnapshot: params.rankingSnapshot,
    vipPolicy,
    qualityBench: params.qualityBench,
    disabledModels: params.disabledModels,
    groups
  });
  pick = await refineCandidateWithDecisionApi(ctx, agentName, vip, pick, params.rankingSnapshot);
  let applied = false;
  let wokeAgent = false;
  let note = pick.reason;
  if (pick.ok && pick.model && target && typeof (agentsApi == null ? void 0 : agentsApi.save) === "function") {
    try {
      const nextCfg = {
        ...target.config && typeof target.config === "object" ? target.config : {},
        model: pick.model,
        provider: pick.group || "nexusmind_openai"
      };
      await agentsApi.save(target.key, { config: nextCfg });
      applied = true;
      if (params.wakeAfter && typeof (agentsApi == null ? void 0 : agentsApi.wake) === "function") {
        try {
          await agentsApi.wake(target.key);
          wokeAgent = true;
        } catch {
        }
      }
      if (params.notify && typeof ((_e = ctx == null ? void 0 : ctx.notifications) == null ? void 0 : _e.send) === "function") {
        try {
          ctx.notifications.send({
            title: vip ? `Failover VIP · ${agentName}` : `Failover Automático · ${agentName}`,
            body: `${fromModel || "anterior"} → ${pick.model} (${errorKind})`
          });
        } catch {
        }
      }
    } catch (err) {
      note = `Falha ao salvar agente: ${(err == null ? void 0 : err.message) || err}`;
    }
  } else if (!target) {
    note = `Agente '${params.agentKeyOrName}' não encontrado no Buzz.`;
  }
  const evt = {
    id: `fo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    agentKey,
    agentName,
    isVip: vip,
    fromModel,
    toModel: pick.model,
    toGroup: pick.group,
    reason: params.errorText || "Failover acionado manualmente",
    httpStatus: resolvedHttpStatus,
    errorKind,
    errorCause,
    trigger: params.trigger,
    applied,
    wokeAgent,
    note
  };
  await appendFailoverLog(ctx, evt);
  try {
    const win = globalThis;
    if (typeof (win == null ? void 0 : win.dispatchEvent) === "function" && typeof (win == null ? void 0 : win.CustomEvent) === "function") {
      win.dispatchEvent(new win.CustomEvent("nexusmind.failover.completed", { detail: evt }));
    }
  } catch {
  }
  return evt;
}
function scanLiveAgentErrors(ctx) {
  var _a, _b, _c, _d, _e;
  const out = [];
  const relaySnap = (_b = (_a = ctx == null ? void 0 : ctx.relay) == null ? void 0 : _a.snapshot) == null ? void 0 : _b.call(_a);
  const activityMap = (_c = relaySnap == null ? void 0 : relaySnap.session) == null ? void 0 : _c.agentActivity;
  if (!activityMap || typeof activityMap !== "object") return out;
  const agentsSnap = ((_e = (_d = ctx == null ? void 0 : ctx.agents) == null ? void 0 : _d.snapshot) == null ? void 0 : _e.call(_d)) || {};
  const allAgents = [...agentsSnap.running || [], ...agentsSnap.agents || []];
  const byPubkey = /* @__PURE__ */ new Map();
  for (const a of allAgents) {
    if (a == null ? void 0 : a.pubkey) byPubkey.set(String(a.pubkey).toLowerCase(), a);
    if (a == null ? void 0 : a.key) byPubkey.set(String(a.key).toLowerCase(), a);
  }
  const entries = activityMap instanceof Map ? Array.from(activityMap.entries()) : Object.entries(activityMap);
  for (const [key, val] of entries) {
    const items = Array.isArray(val) ? val : val && typeof val === "object" ? [val] : [];
    for (const item of items) {
      const errText = String((item == null ? void 0 : item.error) || (item == null ? void 0 : item.statusText) || (item == null ? void 0 : item.message) || "");
      const isErr = (item == null ? void 0 : item.status) === "error" || /ran into this error|weekly limit|malformed_function_call|stream ended|resource not found \(404\)|http 429|50[234]/i.test(errText);
      if (!isErr || !errText) continue;
      const kind = classifyGatewayError(errText);
      if (kind === "ok" || kind === "unknown") continue;
      const pub = String((item == null ? void 0 : item.agentPubkey) || (item == null ? void 0 : item.pubkey) || key || "").toLowerCase();
      const agent = byPubkey.get(pub);
      const agentKey = (agent == null ? void 0 : agent.key) || key;
      const agentName = (agent == null ? void 0 : agent.name) || (item == null ? void 0 : item.agentName) || key;
      const turnId = String((item == null ? void 0 : item.turnId) || (item == null ? void 0 : item.id) || (item == null ? void 0 : item.updatedAt) || "");
      const signature = `${agentKey}:${kind}:${turnId || errText.slice(0, 48)}`;
      out.push({
        agentKey,
        agentName,
        errorText: errText.slice(0, 220),
        errorKind: kind,
        signature
      });
    }
  }
  return out;
}
function fmtRemaining(expiresAt) {
  const diff = Date.parse(expiresAt) - Date.now();
  if (!Number.isFinite(diff) || diff <= 0) return "expirando";
  const mins = Math.ceil(diff / 6e4);
  if (mins >= 60) return `${Math.floor(mins / 60)}h ${mins % 60}m`;
  return `${mins}m`;
}
function fmtTime(iso) {
  try {
    return new Date(iso).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  } catch {
    return iso;
  }
}
function isValidModelId(val) {
  const s = String(val || "").trim();
  if (!s) return false;
  const low = s.toLowerCase();
  return low !== "padrão" && low !== "padrao" && low !== "default" && low !== "none" && low !== "null";
}
function normalizeModelId(val) {
  return String(val || "").trim().toLowerCase();
}
function uniqueModels(list) {
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const raw of list) {
    if (!isValidModelId(raw)) continue;
    const clean = raw.trim();
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}
function createAutopilotFailoverTabComponent(ctx, groups) {
  const React = ctx.react;
  const h = React.createElement;
  return function AutopilotFailoverTab({
    models,
    disabledModels,
    vipPolicy,
    onUpdateVipPolicy,
    autopilotCfg,
    onUpdateAutopilotCfg,
    quarantines,
    onRefreshQuarantines,
    qualityBench,
    onUpdateQualityBench,
    failoverLog,
    onRefreshFailoverLog,
    rankingSnapshot,
    onNotify
  }) {
    const [benchRunning, setBenchRunning] = React.useState(false);
    const [benchScopeActive, setBenchScopeActive] = React.useState(null);
    const [benchProgress, setBenchProgress] = React.useState("");
    const [singleTestingModel, setSingleTestingModel] = React.useState(null);
    const [benchFilter, setBenchFilter] = React.useState("all");
    const [failoverBusyAgent, setFailoverBusyAgent] = React.useState(null);
    const [cpVipLadders, setCpVipLadders] = React.useState(null);
    const [irisLadderInput, setIrisLadderInput] = React.useState(
      () => (vipPolicy.vipFallbackChain || []).join(", ")
    );
    const [diretoriaLadderInput, setDiretoriaLadderInput] = React.useState(
      () => (vipPolicy.vipFallbackChain || []).join(", ")
    );
    const [savingVipTier, setSavingVipTier] = React.useState(null);
    const refreshVipLadders = React.useCallback(async () => {
      const loaded = await loadVipLaddersFromControlPlane(ctx);
      if (!loaded) return;
      setCpVipLadders(loaded);
      const irisList = loaded["tier/vip-iris"].map((e) => e.model);
      const dirList = loaded["tier/diretoria"].map((e) => e.model);
      if (irisList.length > 0) setIrisLadderInput(irisList.join(", "));
      if (dirList.length > 0) setDiretoriaLadderInput(dirList.join(", "));
    }, []);
    React.useEffect(() => {
      void refreshVipLadders();
    }, [refreshVipLadders]);
    const buzzAgents = React.useMemo(() => {
      var _a, _b;
      try {
        const snap = ((_b = (_a = ctx == null ? void 0 : ctx.agents) == null ? void 0 : _a.snapshot) == null ? void 0 : _b.call(_a)) || {};
        const seen = /* @__PURE__ */ new Set();
        const list = [];
        for (const pool of [snap.running, snap.agents]) {
          if (!Array.isArray(pool)) continue;
          for (const a of pool) {
            if (!(a == null ? void 0 : a.key) || seen.has(a.key)) continue;
            seen.add(a.key);
            list.push(a);
          }
        }
        return list.sort((a, b) => String(a.name || a.key).localeCompare(String(b.name || b.key)));
      } catch {
        return [];
      }
    }, [failoverLog.length, failoverBusyAgent]);
    const vipAgents = buzzAgents.filter((a) => isVipAgent(a.name || a.key, vipPolicy));
    const workerAgents = buzzAgents.filter((a) => !isVipAgent(a.name || a.key, vipPolicy));
    const providerHintByModel = React.useMemo(() => {
      var _a, _b;
      const map = /* @__PURE__ */ new Map();
      for (const m of models || []) {
        const mid = String((m == null ? void 0 : m.id) || "").trim();
        const grp = (m == null ? void 0 : m.primaryGroup) || (Array.isArray(m == null ? void 0 : m.groups) ? m.groups[0] : void 0);
        if (mid && grp && groups[grp]) {
          map.set(mid.toLowerCase(), grp);
        }
      }
      for (const a of buzzAgents) {
        const mid = String(((_a = a == null ? void 0 : a.config) == null ? void 0 : _a.model) || "").trim();
        const prov = String(((_b = a == null ? void 0 : a.config) == null ? void 0 : _b.provider) || "").trim();
        if (isValidModelId(mid) && prov && groups[prov] && !map.has(mid.toLowerCase())) {
          map.set(mid.toLowerCase(), prov);
        }
      }
      return map;
    }, [models, buzzAgents]);
    const resolveGroupForModel2 = (modelId) => {
      if (isLocalRouterTierModel(modelId)) {
        return {
          id: "nexusmind_router",
          platformKey: "router",
          groupName: "Roteador Local",
          displayName: "NexusMind Local Router (4199)",
          defaultKey: "local-router",
          defaultModel: modelId,
          defaultCtx: 131072,
          defaultOut: 8192
        };
      }
      const hinted = providerHintByModel.get(modelId.toLowerCase());
      if (hinted && groups[hinted]) return groups[hinted];
      if (modelId.includes("/") || modelId.toLowerCase().includes(":free")) {
        if (groups.nexusmind_openai) return groups.nexusmind_openai;
      }
      return inferCanonicalGroupForModel(modelId, groups);
    };
    const vipAgentActiveModels = React.useMemo(
      () => uniqueModels(vipAgents.map((a) => {
        var _a;
        return String(((_a = a == null ? void 0 : a.config) == null ? void 0 : _a.model) || "");
      })),
      [vipAgents]
    );
    const allAgentActiveModels = React.useMemo(
      () => uniqueModels(buzzAgents.map((a) => {
        var _a;
        return String(((_a = a == null ? void 0 : a.config) == null ? void 0 : _a.model) || "");
      })),
      [buzzAgents]
    );
    const allVipTargetModels = React.useMemo(() => {
      const cpIris = ((cpVipLadders == null ? void 0 : cpVipLadders["tier/vip-iris"]) || []).map((e) => e.model);
      const cpDir = ((cpVipLadders == null ? void 0 : cpVipLadders["tier/diretoria"]) || []).map((e) => e.model);
      const controlPlaneModels = [...cpIris, ...cpDir];
      return uniqueModels([
        ...vipAgentActiveModels,
        ...controlPlaneModels.length > 0 ? controlPlaneModels : vipPolicy.vipFallbackChain || [],
        ...vipPolicy.vipModels || []
      ]);
    }, [vipAgentActiveModels, cpVipLadders, vipPolicy.vipModels, vipPolicy.vipFallbackChain]);
    const vipModelSet = React.useMemo(
      () => new Set(allVipTargetModels.map(normalizeModelId)),
      [allVipTargetModels]
    );
    const inUseModelSet = React.useMemo(
      () => new Set(allAgentActiveModels.map(normalizeModelId)),
      [allAgentActiveModels]
    );
    const findBenchForModel = (rawModel) => {
      if (!isValidModelId(rawModel)) return null;
      const exact = qualityBench[rawModel.trim()];
      if (exact) return exact;
      const low = rawModel.trim().toLowerCase();
      const short = String(rawModel.split("/").pop() || rawModel).trim().toLowerCase();
      for (const [k, v] of Object.entries(qualityBench || {})) {
        const kl = k.toLowerCase();
        if (kl === low || kl === short || String(k.split("/").pop() || k).toLowerCase() === short) {
          return v;
        }
      }
      return null;
    };
    const quarantineList = Object.values(quarantines || {});
    const benchList = Object.values(qualityBench || {}).sort((a, b) => {
      if (a.online !== b.online) return a.online ? -1 : 1;
      if (a.toolCallOk !== b.toolCallOk) return a.toolCallOk ? -1 : 1;
      return b.qualityScore - a.qualityScore;
    });
    const toolOkCount = benchList.filter((b) => b.online && b.toolCallOk).length;
    const benchIssuesCount = benchList.filter((b) => !b.online || !b.toolCallOk).length;
    const benchVipCount = benchList.filter((b) => vipModelSet.has(normalizeModelId(b.model))).length;
    const benchInUseCount = benchList.filter((b) => inUseModelSet.has(normalizeModelId(b.model))).length;
    const filteredBenchList = React.useMemo(() => {
      return benchList.filter((b) => {
        if (benchFilter === "vip") return vipModelSet.has(normalizeModelId(b.model));
        if (benchFilter === "in_use") return inUseModelSet.has(normalizeModelId(b.model));
        if (benchFilter === "ok") return b.online && b.toolCallOk;
        if (benchFilter === "issues") return !b.online || !b.toolCallOk;
        return true;
      });
    }, [benchList, benchFilter, vipModelSet, inUseModelSet]);
    const handleRunQualityBench = async (scope) => {
      setBenchRunning(true);
      setBenchScopeActive(scope);
      try {
        let targetModels = [];
        let scopeLabel = "";
        if (scope === "vip_all") {
          targetModels = allVipTargetModels;
          scopeLabel = "VIPs (agentes VIP + marcados + cadeia)";
        } else if (scope === "in_use") {
          targetModels = allAgentActiveModels;
          scopeLabel = "modelos em uso nos agentes";
        } else {
          const fromRank = ((rankingSnapshot == null ? void 0 : rankingSnapshot.models) || []).filter((r) => r.accessMode === "auto" && !r.isDisabled).slice(0, 8).map((r) => r.model);
          targetModels = fromRank.length > 0 ? fromRank : Object.values(groups).filter((g) => g.id !== "nexusmind_anthropic").map((g) => g.defaultModel);
          scopeLabel = "Pool Auto (Top 8)";
        }
        if (targetModels.length === 0) {
          onNotify({ type: "info", text: `Nenhum modelo encontrado para testar em ${scopeLabel}.` });
          return;
        }
        const candidates = targetModels.map((m) => ({
          model: m,
          group: resolveGroupForModel2(m)
        }));
        if (scope === "vip_all") setBenchFilter("vip");
        else if (scope === "in_use") setBenchFilter("in_use");
        else setBenchFilter("all");
        setBenchProgress(`Testando 0/${candidates.length} (${scopeLabel})...`);
        const updated = await runBatchQualityBench(ctx, candidates, (done, total, latest) => {
          setBenchProgress(
            `${done}/${total} — ${latest.model} (${latest.online ? latest.toolCallOk ? `TC OK (${latest.qualityScore})` : `Sem TC (${latest.qualityScore})` : latest.errorKind})`
          );
        });
        onUpdateQualityBench(updated);
        await syncQualityBenchToOrgfyEval(ctx, updated);
        const testedResults = targetModels.map((m) => updated[m]).filter(Boolean);
        const okTc = testedResults.filter((r) => r.online && r.toolCallOk).length;
        const failed = testedResults.filter((r) => !r.online || !r.toolCallOk).length;
        onNotify({
          type: failed > 0 ? "info" : "success",
          text: `Bench ${scopeLabel}: ${okTc}/${testedResults.length} OK em Tool-Calling${failed > 0 ? `, ${failed} com falha` : ""}. Ranking e OrgFy sincronizados.`
        });
      } finally {
        setBenchRunning(false);
        setBenchScopeActive(null);
        setBenchProgress("");
      }
    };
    const handleTestSingleBenchModel = async (modelId) => {
      setSingleTestingModel(modelId);
      try {
        const grp = resolveGroupForModel2(modelId);
        const res = await runModelQualityProbe(ctx, modelId, grp);
        const next = { ...qualityBench || {}, [modelId]: res };
        await saveQualityBench(ctx, next);
        await syncQualityBenchToOrgfyEval(ctx, next);
        onUpdateQualityBench(next);
        onNotify({
          type: res.online && res.toolCallOk ? "success" : "error",
          text: res.online && res.toolCallOk ? `${modelId}: OK (Tool-Calling, ${res.latencyMs} ms, ${res.qualityScore}/100).` : `${modelId}: ${res.errorMsg || res.errorKind} (${res.qualityScore}/100).`
        });
      } finally {
        setSingleTestingModel(null);
      }
    };
    const handleClearBenchHistory = async () => {
      await saveQualityBench(ctx, {});
      onUpdateQualityBench({});
      onNotify({ type: "info", text: "Histórico do benchmark limpo." });
    };
    const handleManualFailover = async (agent) => {
      setFailoverBusyAgent(agent.key);
      try {
        const evt = await executeAgentFailover(ctx, groups, {
          agentKeyOrName: agent.key,
          errorText: "Failover manual acionado no Cockpit NexusMind",
          trigger: "manual",
          rankingSnapshot,
          vipPolicy,
          qualityBench,
          disabledModels,
          wakeAfter: autopilotCfg.wakeOnFailover,
          notify: autopilotCfg.notifyOnFailover
        });
        onRefreshQuarantines();
        onRefreshFailoverLog();
        onNotify({
          type: evt.applied ? "success" : "error",
          text: evt.applied ? `${evt.agentName}: ${evt.fromModel || "anterior"} → ${evt.toModel}` : evt.note || `Não foi possível trocar ${evt.agentName}.`
        });
      } finally {
        setFailoverBusyAgent(null);
      }
    };
    const handleSaveVipTierLadder = async (tierId, rawText) => {
      const entries = parseVipLadderInput(rawText, (m) => resolveGroupForModel2(m).id);
      if (entries.length === 0) {
        onNotify({ type: "error", text: `Informe ao menos 1 modelo para ${tierId}.` });
        return;
      }
      setSavingVipTier(tierId);
      try {
        const res = await saveVipLadderToControlPlane(ctx, tierId, entries);
        if (!res.ok) {
          onNotify({ type: "error", text: res.message });
          return;
        }
        const nextLadders = {
          "tier/vip-iris": tierId === "tier/vip-iris" ? entries : (cpVipLadders == null ? void 0 : cpVipLadders["tier/vip-iris"]) || [],
          "tier/diretoria": tierId === "tier/diretoria" ? entries : (cpVipLadders == null ? void 0 : cpVipLadders["tier/diretoria"]) || [],
          manualTierGroups: Array.from(/* @__PURE__ */ new Set([...(cpVipLadders == null ? void 0 : cpVipLadders.manualTierGroups) || [], res.groupKey])),
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        setCpVipLadders(nextLadders);
        const mergedChain = uniqueModels([
          ...nextLadders["tier/vip-iris"].map((e) => e.model),
          ...nextLadders["tier/diretoria"].map((e) => e.model)
        ]);
        if (mergedChain.length > 0) {
          onUpdateVipPolicy({ ...vipPolicy, vipFallbackChain: mergedChain });
        }
        onNotify({ type: "success", text: res.message });
      } finally {
        setSavingVipTier(null);
      }
    };
    const handleQuickProtectVips = () => {
      const next = applyQuickVipPreset(vipPolicy, models);
      onUpdateVipPolicy(next);
      onNotify({
        type: "success",
        text: "Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + modelos frontier travados para Iris e Conselho."
      });
    };
    return h(
      "div",
      { style: { display: "flex", flexDirection: "column", gap: "14px" } },
      // 1. KPI Strip do Autopiloto
      h(
        "div",
        { className: "nm-kpi-grid" },
        h(
          "div",
          { className: "nm-kpi-card" },
          h(
            "div",
            { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
            h("span", { className: "nm-kpi-label" }, "Autopiloto failover"),
            h(
              "span",
              { className: "nm-pill", "data-tone": autopilotCfg.enabled ? "ok" : "warn" },
              autopilotCfg.enabled ? "Ativo" : "Pausado"
            )
          ),
          h("div", { className: "nm-kpi-val nm-num" }, autopilotCfg.enabled ? "Vigilância 24/7" : "Manual"),
          h(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `Verificação a cada ${autopilotCfg.pollIntervalSec}s, ${failoverLog.length} eventos`
          )
        ),
        h(
          "div",
          { className: "nm-kpi-card" },
          h("span", { className: "nm-kpi-label" }, "Escudo VIP (Iris e Conselho)"),
          h("div", { className: "nm-kpi-val nm-num" }, `${vipAgents.length} VIP / ${workerAgents.length} pool`),
          h(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `${allVipTargetModels.length} modelos VIP (${vipAgentActiveModels.length} em uso, ${vipPolicy.vipModels.length} marcados)`
          )
        ),
        h(
          "div",
          { className: "nm-kpi-card" },
          h("span", { className: "nm-kpi-label" }, "Circuit breaker (quarentena)"),
          h(
            "div",
            { className: "nm-kpi-val nm-num", style: { color: quarantineList.length > 0 ? "var(--nm-danger)" : "var(--nm-ok)" } },
            `${quarantineList.length} isolado${quarantineList.length === 1 ? "" : "s"}`
          ),
          h(
            "div",
            { style: { fontSize: "11px", color: "var(--nm-muted)" } },
            quarantineList.length > 0 ? "Auto-expira após cooldown" : "Nenhum modelo em quarentena"
          )
        ),
        h(
          "div",
          { className: "nm-kpi-card" },
          h("span", { className: "nm-kpi-label" }, "Benchmark tool-calling"),
          h("div", { className: "nm-kpi-val nm-num" }, benchList.length > 0 ? `${toolOkCount}/${benchList.length} OK` : "Não rodado"),
          h(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            benchProgress || (benchIssuesCount > 0 ? `${benchIssuesCount} modelo(s) com erro ou sem TC` : "Valida tool_calls, stream e latência")
          )
        )
      ),
      // 2. Controles do Autopiloto + Ações Rápidas (com escopos claros e contagens reais)
      h(
        "div",
        {
          className: "nm-card-pad",
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px"
          }
        },
        h(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap" } },
          h(
            "label",
            { style: { display: "inline-flex", alignItems: "center", gap: "7px", fontSize: "12px", fontWeight: 600, cursor: "pointer" } },
            h("input", {
              type: "checkbox",
              className: "nm-check",
              checked: autopilotCfg.enabled,
              onChange: (e) => onUpdateAutopilotCfg({ ...autopilotCfg, enabled: Boolean(e.target.checked) })
            }),
            "Auto-Failover Inteligente"
          ),
          h(
            "label",
            { style: { display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "11.5px", color: "var(--nm-fg-secondary)", cursor: "pointer" } },
            h("input", {
              type: "checkbox",
              className: "nm-check",
              checked: autopilotCfg.wakeOnFailover,
              onChange: (e) => onUpdateAutopilotCfg({ ...autopilotCfg, wakeOnFailover: Boolean(e.target.checked) })
            }),
            "Acordar agente após troca"
          ),
          h(
            "label",
            { style: { display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "11.5px", color: "var(--nm-fg-secondary)", cursor: "pointer" } },
            h("input", {
              type: "checkbox",
              className: "nm-check",
              checked: vipPolicy.autoProtectAnthropic,
              onChange: (e) => onUpdateVipPolicy({ ...vipPolicy, autoProtectAnthropic: Boolean(e.target.checked) })
            }),
            "Travar toda Anthropic como VIP"
          )
        ),
        h(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "soft",
              onClick: handleQuickProtectVips
            },
            "Proteger VIPs (1-clique)"
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "primary",
              "data-bench-vip-all": "true",
              disabled: benchRunning || allVipTargetModels.length === 0,
              onClick: () => handleRunQualityBench("vip_all"),
              title: `Testa todos os ${allVipTargetModels.length} modelos VIP: modelos atuais dos agentes VIP + marcados como VIP + cadeia de fallback`
            },
            benchRunning && benchScopeActive === "vip_all" ? "Testando VIPs..." : `Testar VIPs (${allVipTargetModels.length})`
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "soft",
              "data-bench-in-use": "true",
              disabled: benchRunning || allAgentActiveModels.length === 0,
              onClick: () => handleRunQualityBench("in_use"),
              title: `Testa todos os ${allAgentActiveModels.length} modelos distintos configurados nos agentes do Buzz agora`
            },
            benchRunning && benchScopeActive === "in_use" ? "Testando em uso..." : `Testar em Uso (${allAgentActiveModels.length})`
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: benchRunning,
              onClick: () => handleRunQualityBench("auto_top"),
              title: "Testa os 8 melhores candidatos do pool automático para workers"
            },
            benchRunning && benchScopeActive === "auto_top" ? "Testando Pool..." : "Bench Pool Auto (Top 8)"
          )
        )
      ),
      // 3. Quarentena / Circuit Breaker (se houver modelos isolados)
      quarantineList.length > 0 && h(
        "div",
        { className: "nm-card" },
        h(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "10px 14px",
              borderBottom: "1px solid var(--nm-border)"
            }
          },
          h("span", { style: { fontSize: "12px", fontWeight: 600, color: "var(--nm-danger)" } }, `Circuit Breaker — ${quarantineList.length} modelo(s) em quarentena`),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              onClick: () => {
                releaseQuarantine();
                onRefreshQuarantines();
                onNotify({ type: "info", text: "Quarentena limpa para todos os modelos." });
              },
              style: { padding: "4px 9px", fontSize: "11px" }
            },
            "Liberar Todos"
          )
        ),
        quarantineList.map(
          (q) => h(
            "div",
            { key: q.model, className: "nm-list-row" },
            h(
              "div",
              { style: { display: "flex", flexDirection: "column", gap: "2px" } },
              h(
                "div",
                { style: { display: "flex", alignItems: "center", gap: "8px" } },
                h("span", { className: "nm-mono", style: { fontSize: "12px", fontWeight: 600 } }, q.model),
                h("span", { className: "nm-pill", "data-tone": "danger" }, q.errorKind),
                h("span", { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } }, `expira em ${fmtRemaining(q.expiresAt)}`)
              ),
              h("div", { style: { fontSize: "11px", color: "var(--nm-muted)" } }, `${q.reason}${q.lastAgent ? ` (${q.lastAgent})` : ""}`)
            ),
            h(
              "button",
              {
                type: "button",
                className: "nm-btn",
                onClick: () => {
                  releaseQuarantine(q.model);
                  onRefreshQuarantines();
                },
                style: { padding: "4px 9px", fontSize: "11px" }
              },
              "Liberar"
            )
          )
        )
      ),
      // 4. Escudo VIP: Cadeia VIP + Agentes VIP vs Pool Automático (com status ao vivo do bench por agente)
      h(
        "div",
        { className: "nm-card-pad", style: { display: "flex", flexDirection: "column", gap: "10px" } },
        h(
          "div",
          { style: { display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" } },
          h("span", { style: { fontSize: "12.5px", fontWeight: 600 } }, "Escadas VIP no Roteador Local (fonte única: model-control-plane.json)"),
          h(
            "span",
            { style: { fontSize: "11px", color: "var(--nm-muted)" } },
            cpVipLadders ? "Sincronizado com group/vip-iris e group/vip-leadership" : "Carregando model-control-plane.json..."
          )
        ),
        h(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: "8px" } },
          h(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
            h("span", { className: "nm-pill", "data-tone": "warn", style: { minWidth: "108px", justifyContent: "center" } }, "tier/vip-iris"),
            h("input", {
              type: "text",
              className: "nm-input nm-mono",
              value: irisLadderInput,
              onChange: (e) => setIrisLadderInput(e.target.value),
              placeholder: "gemini-4-hydrogen-sonar, gemini-4-hydrogen-high, claude-sonnet-4-6",
              style: { flex: "1", minWidth: "260px" }
            }),
            h(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "soft",
                disabled: savingVipTier === "tier/vip-iris",
                onClick: () => handleSaveVipTierLadder("tier/vip-iris", irisLadderInput)
              },
              savingVipTier === "tier/vip-iris" ? "Salvando..." : "Salvar Iris"
            )
          ),
          h(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
            h("span", { className: "nm-pill", "data-tone": "info", style: { minWidth: "108px", justifyContent: "center" } }, "tier/diretoria"),
            h("input", {
              type: "text",
              className: "nm-input nm-mono",
              value: diretoriaLadderInput,
              onChange: (e) => setDiretoriaLadderInput(e.target.value),
              placeholder: "gemini-4-hydrogen-high, claude-sonnet-4-6, gemini-4-hydrogen-sonar",
              style: { flex: "1", minWidth: "260px" }
            }),
            h(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "soft",
                disabled: savingVipTier === "tier/diretoria",
                onClick: () => handleSaveVipTierLadder("tier/diretoria", diretoriaLadderInput)
              },
              savingVipTier === "tier/diretoria" ? "Salvando..." : "Salvar Diretoria"
            )
          )
        ),
        allVipTargetModels.length > 0 && h(
          "div",
          { style: { fontSize: "11px", color: "var(--nm-muted)", lineHeight: "1.45" } },
          h("strong", { style: { color: "var(--nm-fg-secondary)", fontWeight: 600 } }, `Modelos incluídos em "Testar VIPs (${allVipTargetModels.length})": `),
          h("span", { className: "nm-mono" }, allVipTargetModels.join(", "))
        ),
        buzzAgents.length > 0 && h(
          "div",
          { style: { display: "flex", flexWrap: "wrap", gap: "6px", paddingTop: "4px" } },
          buzzAgents.map((a) => {
            var _a;
            const vip = isVipAgent(a.name || a.key, vipPolicy);
            const rawModel = String(((_a = a.config) == null ? void 0 : _a.model) || "padrão");
            const shortModel = rawModel.split("/").pop() || rawModel;
            const bench = findBenchForModel(rawModel);
            const healthDotColor = !bench ? null : !bench.online ? "var(--nm-danger)" : bench.toolCallOk ? "var(--nm-ok)" : "var(--nm-warn)";
            const healthTitle = !bench ? "Modelo ainda não testado no Bench" : !bench.online ? `Falha no Bench: ${bench.errorMsg || bench.errorKind}` : bench.toolCallOk ? `Bench OK, Tool-Calling válido (${bench.latencyMs ?? "?"} ms, ${bench.qualityScore}/100)` : `Respondeu mas falhou em Tool-Calling (${bench.qualityScore}/100)`;
            return h(
              "div",
              {
                key: a.key,
                className: "nm-surface",
                title: healthTitle,
                style: {
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "7px",
                  padding: "4px 8px",
                  fontSize: "11px",
                  borderColor: bench && (!bench.online || !bench.toolCallOk) ? "var(--nm-danger)" : vip ? "var(--nm-warn-border)" : "var(--nm-border)"
                }
              },
              healthDotColor && h("span", {
                style: {
                  width: "7px",
                  height: "7px",
                  borderRadius: "999px",
                  backgroundColor: healthDotColor,
                  flexShrink: 0
                }
              }),
              h("span", { style: { fontWeight: 600 } }, a.name || a.key),
              h("span", { style: { fontSize: "10.5px", color: "var(--nm-muted)" } }, shortModel),
              h(
                "button",
                {
                  type: "button",
                  className: "nm-pill",
                  "data-tone": vip ? "warn" : "info",
                  onClick: () => onUpdateVipPolicy(toggleVipAgent(vipPolicy, a.name || a.key)),
                  title: vip ? "Agente VIP protegido (clique para mover ao Pool Auto)" : "Agente no Pool Auto (clique para promover a VIP)",
                  style: { cursor: "pointer" }
                },
                vip ? "VIP" : "Pool"
              ),
              h(
                "button",
                {
                  type: "button",
                  className: "nm-btn",
                  "data-variant": "ghost",
                  disabled: failoverBusyAgent === a.key,
                  onClick: () => handleManualFailover(a),
                  title: "Forçar failover inteligente agora",
                  style: { padding: "1px 5px", fontSize: "10px" }
                },
                failoverBusyAgent === a.key ? "..." : "Trocar"
              )
            );
          })
        )
      ),
      // 5. Resultados do Benchmark de Qualidade (Tool-Calling + Stream + Filtros + Re-testar)
      benchList.length > 0 && h(
        "div",
        { className: "nm-card", style: { overflowX: "auto" } },
        h(
          "div",
          {
            style: {
              padding: "10px 14px",
              borderBottom: "1px solid var(--nm-border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "8px"
            }
          },
          h(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
            h("span", { style: { fontSize: "12px", fontWeight: 600 } }, `Benchmark de Qualidade Real (${filteredBenchList.length}/${benchList.length})`),
            h(
              "div",
              { className: "nm-segmented" },
              [
                { id: "all", label: `Todos (${benchList.length})` },
                { id: "vip", label: `VIPs (${benchVipCount})` },
                { id: "in_use", label: `Em uso (${benchInUseCount})` },
                { id: "ok", label: `TC OK (${toolOkCount})` },
                { id: "issues", label: `Com problema (${benchIssuesCount})` }
              ].map(
                (tab) => h(
                  "button",
                  {
                    key: tab.id,
                    type: "button",
                    className: "nm-seg-btn",
                    "data-active": benchFilter === tab.id ? "true" : "false",
                    onClick: () => setBenchFilter(tab.id),
                    style: { fontSize: "10.5px", padding: "3px 7px" }
                  },
                  tab.label
                )
              )
            )
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "ghost",
              onClick: handleClearBenchHistory,
              style: { fontSize: "11px", padding: "3px 8px" }
            },
            "Limpar histórico"
          )
        ),
        h(
          "table",
          { className: "nm-table" },
          h(
            "thead",
            null,
            h(
              "tr",
              null,
              ["Modelo", "Escopo", "Qualidade", "Tool-call", "Stream", "Latência", "Estado / erro", "Ação"].map(
                (col) => h("th", { key: col }, col)
              )
            )
          ),
          h(
            "tbody",
            null,
            filteredBenchList.length === 0 ? h(
              "tr",
              null,
              h("td", { colSpan: 8, style: { padding: "18px", textAlign: "center", color: "var(--nm-muted)", fontSize: "11.5px" } }, "Nenhum modelo testado neste filtro.")
            ) : filteredBenchList.slice(0, 30).map((b) => {
              const isVipM = vipModelSet.has(normalizeModelId(b.model));
              const isInUseM = inUseModelSet.has(normalizeModelId(b.model));
              const isTestingThis = singleTestingModel === b.model;
              return h(
                "tr",
                { key: b.model },
                h(
                  "td",
                  { className: "nm-mono", style: { fontWeight: 500 } },
                  h("span", null, b.model),
                  h(
                    "span",
                    { style: { marginLeft: "6px", fontSize: "10px", color: "var(--nm-muted)" } },
                    b.resolvedModel ? `→ ${b.resolvedModel}` : String(b.group || "").replace("nexusmind_", "")
                  )
                ),
                h(
                  "td",
                  null,
                  h(
                    "div",
                    { style: { display: "flex", gap: "4px", flexWrap: "wrap" } },
                    isVipM && h("span", { className: "nm-pill", "data-tone": "warn", style: { fontSize: "9.5px" } }, "VIP"),
                    isInUseM && h("span", { className: "nm-pill", "data-tone": "info", style: { fontSize: "9.5px" } }, "Em uso"),
                    !isVipM && !isInUseM && h("span", { style: { fontSize: "10px", color: "var(--nm-muted)" } }, "Pool")
                  )
                ),
                h(
                  "td",
                  {
                    className: "nm-num",
                    style: {
                      fontWeight: 700,
                      color: b.qualityScore >= 75 ? "var(--nm-ok)" : b.qualityScore >= 40 ? "var(--nm-warn)" : "var(--nm-danger)"
                    }
                  },
                  `${b.qualityScore}/100`
                ),
                h(
                  "td",
                  null,
                  h("span", { className: "nm-pill", "data-tone": b.toolCallOk ? "ok" : "danger" }, b.toolCallOk ? "OK" : "Falhou")
                ),
                h(
                  "td",
                  null,
                  h("span", { className: "nm-pill", "data-tone": b.streamOk ? "ok" : "danger" }, b.streamOk ? "Íntegro" : "Corte")
                ),
                h("td", { className: "nm-num", style: { color: "var(--nm-muted)" } }, b.latencyMs !== null ? `${b.latencyMs}ms` : "—"),
                h("td", { style: { fontSize: "11px", color: b.online ? "var(--nm-muted)" : "var(--nm-danger)" } }, b.errorMsg || "Saudável"),
                h(
                  "td",
                  null,
                  h(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      disabled: isTestingThis || benchRunning,
                      onClick: () => handleTestSingleBenchModel(b.model),
                      style: { padding: "3px 7px", fontSize: "10px" }
                    },
                    isTestingThis ? "..." : "Re-testar"
                  )
                )
              );
            })
          )
        )
      ),
      // 6. Histórico de Failovers
      h(
        "div",
        { className: "nm-card", style: { overflowX: "auto" } },
        h(
          "div",
          { style: { padding: "10px 14px", borderBottom: "1px solid var(--nm-border)", fontSize: "12px", fontWeight: 600 } },
          `Telemetria de Failovers (${failoverLog.length})`
        ),
        failoverLog.length === 0 ? h(
          "div",
          { style: { padding: "20px", textAlign: "center", fontSize: "12px", color: "var(--nm-muted)" } },
          "Nenhum failover disparado ainda. O watchdog monitora erros reais (404, weekly limit, stream ended, malformed_function_call) e troca automaticamente."
        ) : h(
          "table",
          { className: "nm-table" },
          h(
            "thead",
            null,
            h("tr", null, ["Hora", "Agente", "Troca", "Erro", "Origem", "Resultado"].map((c) => h("th", { key: c }, c)))
          ),
          h(
            "tbody",
            null,
            failoverLog.slice(0, 15).map((ev) => {
              const errDisp = formatFailoverErrorDisplay(ev);
              return h(
                "tr",
                { key: ev.id },
                h("td", { className: "nm-num", style: { fontSize: "11.5px", color: "var(--nm-muted)" } }, fmtTime(ev.timestamp)),
                h(
                  "td",
                  null,
                  h("span", { style: { fontWeight: 600 } }, ev.agentName),
                  ev.isVip && h("span", { className: "nm-pill", "data-tone": "warn", style: { marginLeft: "6px", fontSize: "9.5px" } }, "VIP")
                ),
                h(
                  "td",
                  { className: "nm-mono", style: { fontSize: "11px" } },
                  `${ev.fromModel || "—"} → ${ev.toModel || "bloqueado"}`
                ),
                h(
                  "td",
                  { title: errDisp.detail },
                  h(
                    "div",
                    { style: { display: "flex", flexDirection: "column", gap: "3px" } },
                    h("span", { className: "nm-pill", "data-tone": errDisp.badge === "manual" ? "info" : "danger", style: { alignSelf: "flex-start" } }, errDisp.badge),
                    h("span", { style: { fontSize: "10.5px", color: "var(--nm-muted)", maxWidth: "280px", whiteSpace: "normal" } }, errDisp.detail)
                  )
                ),
                h("td", { style: { fontSize: "11.5px", color: "var(--nm-muted)" } }, ev.trigger),
                h(
                  "td",
                  null,
                  h(
                    "span",
                    { className: "nm-pill", "data-tone": ev.applied ? "ok" : "warn" },
                    ev.applied ? ev.wokeAgent ? "Aplicado + Wake" : "Aplicado" : "Protegido"
                  )
                )
              );
            })
          )
        )
      )
    );
  };
}
const TIER_DISPLAY = [
  { alias: "tier/vip-iris", groupKey: "group/vip-iris", label: "VIP Iris (CEO)", badge: "VIP (Sticky Retry 2×5s)" },
  { alias: "tier/diretoria", groupKey: "group/vip-leadership", label: "Diretoria & Conselho", badge: "VIP" },
  { alias: "tier/frontier", groupKey: "group/frontier", label: "Frontier / Arquitetura (Pool Auto)" },
  { alias: "tier/reasoning", groupKey: "group/reasoning", label: "Raciocínio / QA (Pool Auto)" },
  { alias: "tier/code", groupKey: "group/code", label: "Código / Dev (Pool Auto)" },
  { alias: "tier/fast", groupKey: "group/fast", label: "Rápido / Operações (Pool Auto)" }
];
const API_PROVIDERS = [
  { id: "nexusmind_openai", shortLabel: "OpenAI", label: "OpenAI / Nvidia / Mistral (nexusmind_openai)" },
  { id: "nexusmind_anthropic", shortLabel: "Anthropic", label: "Anthropic Claude (nexusmind_anthropic)" },
  { id: "nexusmind_antigravity", shortLabel: "Antigravity", label: "Antigravity / Gemini (nexusmind_antigravity)" },
  { id: "nexusmind_grok", shortLabel: "Grok", label: "xAI Grok (nexusmind_grok)" }
];
function providerShortLabel(providerId) {
  const found = API_PROVIDERS.find((p) => p.id === providerId);
  if (found) return found.shortLabel;
  return String(providerId || "OpenAI").replace(/^nexusmind_/, "");
}
function formatUptime(sec) {
  if (!sec || sec < 0) return "—";
  if (sec < 60) return `${Math.round(sec)}s`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m ${Math.round(sec % 60)}s`;
  const h = Math.floor(sec / 3600);
  const m = Math.floor(sec % 3600 / 60);
  return `${h}h ${m}m`;
}
function formatShortTime(ts) {
  if (!ts) return "—";
  try {
    return new Date(ts).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  } catch {
    return ts.slice(11, 19) || "—";
  }
}
function createLocalRouterTabComponent(ctx) {
  const React = ctx.react;
  const h = React.createElement;
  return function LocalRouterTab(props) {
    const [health, setHealth] = React.useState(null);
    const [metrics, setMetrics] = React.useState(null);
    const [busyAction, setBusyAction] = React.useState(null);
    const [tierProbes, setTierProbes] = React.useState({});
    const [testingTier, setTestingTier] = React.useState(null);
    const [editingTier, setEditingTier] = React.useState(null);
    const [draftApi, setDraftApi] = React.useState("nexusmind_anthropic");
    const [draftModel, setDraftModel] = React.useState("");
    const [draftCustomModel, setDraftCustomModel] = React.useState("");
    const [draftPosition, setDraftPosition] = React.useState("0");
    const [savingTier, setSavingTier] = React.useState(null);
    const catalogModels = React.useMemo(() => {
      if (Array.isArray(props.models) && props.models.length > 0) return props.models;
      try {
        const cached = localStorage.getItem("nexusmind_cached_models");
        return cached ? JSON.parse(cached) : [];
      } catch {
        return [];
      }
    }, [props.models]);
    const modelsForDraftApi = React.useMemo(() => {
      const list = catalogModels.filter((m) => {
        const grps = Array.isArray(m == null ? void 0 : m.groups) ? m.groups : (m == null ? void 0 : m.primaryGroup) ? [m.primaryGroup] : [];
        return grps.includes(draftApi);
      }).map((m) => String((m == null ? void 0 : m.id) || "").trim()).filter(Boolean);
      const unique = Array.from(new Set(list)).sort((a, b) => a.localeCompare(b));
      if (unique.length > 0) return unique;
      if (draftApi === "nexusmind_anthropic") {
        return ["claude-sonnet-4-6", "claude-opus-4-6", "claude-sonnet-5-5", "claude-opus-5-5", "claude-haiku-5-5"];
      }
      if (draftApi === "nexusmind_antigravity") {
        return ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-3.8-flash", "claude-opus-4-6-thinking"];
      }
      if (draftApi === "nexusmind_grok") {
        return ["grok-4.5", "grok-4", "grok-3"];
      }
      return [
        "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b",
        "nvidia/nvidia/nemotron-3.5-bolt-e4b",
        "nvidia/mistralai/mistral-large-4-1t-a52b",
        "gpt-6.1-terra",
        "gpt-6.2-sol"
      ];
    }, [catalogModels, draftApi]);
    React.useEffect(() => {
      if (!modelsForDraftApi.includes(draftModel)) {
        setDraftModel(modelsForDraftApi[0] || "");
      }
    }, [modelsForDraftApi, draftModel]);
    const refreshAll = React.useCallback(async () => {
      const [hRes, mRes] = await Promise.all([getRouterHealth(ctx), getRouterMetrics(ctx)]);
      setHealth(hRes);
      setMetrics(mRes);
    }, []);
    React.useEffect(() => {
      void refreshAll();
      const timer = setInterval(() => {
        void refreshAll();
      }, 8e3);
      return () => clearInterval(timer);
    }, [refreshAll]);
    const runAction = async (actionId, fn) => {
      var _a;
      setBusyAction(actionId);
      try {
        const res = await fn();
        (_a = props.onNotify) == null ? void 0 : _a.call(props, { type: res.ok ? "success" : "error", text: res.message });
        await refreshAll();
      } finally {
        setBusyAction(null);
      }
    };
    const handleProbeTier = async (tierAlias) => {
      var _a;
      setTestingTier(tierAlias);
      try {
        const res = await testRouterTier(ctx, tierAlias);
        setTierProbes((prev) => ({ ...prev, [tierAlias]: res }));
        (_a = props.onNotify) == null ? void 0 : _a.call(props, {
          type: res.ok ? "success" : "error",
          text: res.ok ? `${tierAlias} → ${res.actualModel || "OK"} (${res.provider || "router"}, hop ${res.hop}, ${res.latencyMs}ms)` : `${tierAlias} falhou: ${res.error || `HTTP ${res.status}`}`
        });
        await refreshAll();
      } finally {
        setTestingTier(null);
      }
    };
    const persistTierEntries = async (groupKey, nextEntries) => {
      var _a;
      setSavingTier(groupKey);
      try {
        const res = await saveManualTierLadder(ctx, groupKey, nextEntries);
        (_a = props.onNotify) == null ? void 0 : _a.call(props, { type: res.ok ? "success" : "error", text: res.message });
        await refreshAll();
      } finally {
        setSavingTier(null);
      }
    };
    const handleMoveModel = async (groupKey, currentLadder, idx, delta) => {
      const targetIdx = idx + delta;
      if (targetIdx < 0 || targetIdx >= currentLadder.length) return;
      const next = currentLadder.map((x) => ({ model: x.model, provider: x.provider }));
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      await persistTierEntries(groupKey, next);
    };
    const handleRemoveModel = async (groupKey, currentLadder, idx) => {
      var _a;
      if (currentLadder.length <= 1) {
        (_a = props.onNotify) == null ? void 0 : _a.call(props, { type: "error", text: "Mantenha pelo menos 1 modelo no tier ou clique em 'Voltar p/ Auto'." });
        return;
      }
      const next = currentLadder.filter((_, i) => i !== idx).map((x) => ({ model: x.model, provider: x.provider }));
      await persistTierEntries(groupKey, next);
    };
    const handleAddModelToTier = async (groupKey, currentLadder) => {
      var _a;
      const chosenModel = draftCustomModel.trim() || draftModel.trim();
      if (!chosenModel) {
        (_a = props.onNotify) == null ? void 0 : _a.call(props, { type: "error", text: "Selecione ou digite um modelo para adicionar." });
        return;
      }
      const base = currentLadder.filter((x) => !(x.model.toLowerCase() === chosenModel.toLowerCase() && x.provider.toLowerCase() === draftApi.toLowerCase())).map((x) => ({ model: x.model, provider: x.provider }));
      const newEntry = { model: chosenModel, provider: draftApi };
      if (draftPosition === "last") {
        base.push(newEntry);
      } else {
        const pos = Math.max(0, Math.min(base.length, Number(draftPosition) || 0));
        base.splice(pos, 0, newEntry);
      }
      setDraftCustomModel("");
      await persistTierEntries(groupKey, base);
    };
    const handleClearManualTier = async (groupKey) => {
      var _a;
      setSavingTier(groupKey);
      try {
        const res = await clearManualTierLadder(ctx, groupKey);
        (_a = props.onNotify) == null ? void 0 : _a.call(props, { type: res.ok ? "success" : "error", text: res.message });
        await refreshAll();
      } finally {
        setSavingTier(null);
      }
    };
    const isOnline = Boolean(health == null ? void 0 : health.online);
    const openModelCircuits = (health == null ? void 0 : health.open_circuits) || {};
    const openProviderCircuits = (health == null ? void 0 : health.open_provider_circuits) || {};
    const manualTierGroups = new Set((health == null ? void 0 : health.manualTierGroups) || []);
    const totalOpenCircuits = Object.keys(openModelCircuits).length + Object.keys(openProviderCircuits).length;
    const absorbedEntries = Object.entries((metrics == null ? void 0 : metrics.absorbed_errors) || {});
    const totalAbsorbed = absorbedEntries.reduce((acc, [, n]) => acc + Number(n || 0), 0);
    return h(
      "div",
      { style: { display: "flex", flexDirection: "column", gap: "14px" } },
      // 1. Barra de Controle do Daemon Local
      h(
        "div",
        {
          className: "nm-surface",
          style: {
            padding: "12px 14px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px"
          }
        },
        h(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
          h(
            "span",
            {
              className: "nm-pill",
              "data-tone": isOnline ? "ok" : "err",
              style: { fontSize: "11px", fontWeight: 600 }
            },
            isOnline ? "Online" : "Offline"
          ),
          h(
            "span",
            { className: "nm-mono", style: { fontSize: "12px", fontWeight: 600, color: "var(--nm-fg)" } },
            LOCAL_ROUTER_BASE_URL$1
          ),
          isOnline && h(
            "span",
            { className: "nm-num", style: { fontSize: "11.5px", color: "var(--nm-muted)" } },
            `v${(health == null ? void 0 : health.version) || "2.0"}, PID ${(health == null ? void 0 : health.pid) || "—"}, uptime ${formatUptime(health == null ? void 0 : health.uptime_sec)}`
          )
        ),
        h(
          "div",
          { style: { display: "flex", gap: "6px", flexWrap: "wrap" } },
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "primary",
              disabled: busyAction !== null,
              onClick: () => runAction("start", () => startOrRestartLocalRouter(ctx))
            },
            busyAction === "start" ? "Iniciando..." : isOnline ? "Reiniciar" : "Iniciar Roteador"
          ),
          isOnline && h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: busyAction !== null,
              onClick: () => runAction("stop", () => stopLocalRouter(ctx))
            },
            busyAction === "stop" ? "Parando..." : "Parar"
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: busyAction !== null || !isOnline,
              onClick: () => runAction("reset", () => resetRouterCircuits(ctx))
            },
            busyAction === "reset" ? "Limpando..." : "Resetar Circuitos"
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: busyAction !== null,
              onClick: () => runAction("register", () => registerRouterProviderViaPlugin(ctx))
            },
            busyAction === "register" ? "Registrando..." : "Registrar Goose & Pi"
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: busyAction !== null,
              onClick: () => runAction("discover", () => runRouterDiscoveryEval(ctx, { maxModels: 80 }))
            },
            busyAction === "discover" ? "Testando 4 APIs..." : "Descobrir & Testar (4 APIs)"
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: busyAction !== null,
              onClick: () => runAction("launchagent", () => installRouterLaunchAgent(ctx))
            },
            busyAction === "launchagent" ? "Instalando..." : "Auto-Start macOS"
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "ghost",
              onClick: () => void refreshAll()
            },
            "Atualizar"
          )
        )
      ),
      // 2. KPI Strip (4 cards)
      h(
        "div",
        { className: "nm-kpi-grid" },
        h(
          "div",
          { className: "nm-kpi-card" },
          h("span", { className: "nm-kpi-label" }, "Taxa de sucesso"),
          h("div", { className: "nm-kpi-val nm-num" }, `${((metrics == null ? void 0 : metrics.success_rate_pct) ?? 100).toFixed(1)}%`),
          h(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `${(metrics == null ? void 0 : metrics.ok_count) ?? 0}/${(metrics == null ? void 0 : metrics.window_size) ?? 0} HTTP 200, ${(metrics == null ? void 0 : metrics.failed_count) ?? 0} falhas`
          )
        ),
        h(
          "div",
          { className: "nm-kpi-card" },
          h("span", { className: "nm-kpi-label" }, "Recuperações em voo"),
          h("div", { className: "nm-kpi-val nm-num" }, String((metrics == null ? void 0 : metrics.hops_recovered) ?? 0)),
          h(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `${totalAbsorbed} erro(s) upstream absorvidos`
          )
        ),
        h(
          "div",
          { className: "nm-kpi-card" },
          h("span", { className: "nm-kpi-label" }, "Latência mediana (p50)"),
          h(
            "div",
            { className: "nm-kpi-val nm-num" },
            (metrics == null ? void 0 : metrics.p50_latency_ms) ? `${(metrics.p50_latency_ms / 1e3).toFixed(2)}s` : "—"
          ),
          h(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            "Circuit breaker de latência ativo (60s/120s)"
          )
        ),
        h(
          "div",
          { className: "nm-kpi-card" },
          h("span", { className: "nm-kpi-label" }, "Circuitos abertos"),
          h("div", { className: "nm-kpi-val nm-num" }, String(totalOpenCircuits)),
          h(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `${Object.keys(openModelCircuits).length} modelo(s), ${Object.keys(openProviderCircuits).length} provedor(es)`
          )
        )
      ),
      // 3. Circuitos Abertos
      totalOpenCircuits > 0 && h(
        "div",
        {
          className: "nm-surface",
          style: {
            padding: "12px 14px",
            borderColor: "var(--nm-warn-border)",
            display: "flex",
            flexDirection: "column",
            gap: "8px"
          }
        },
        h(
          "div",
          { style: { fontSize: "12px", fontWeight: 600, color: "var(--nm-warn)" } },
          "Circuit breakers ativos (cooldown 180s)"
        ),
        h(
          "div",
          { style: { display: "flex", flexWrap: "wrap", gap: "8px" } },
          ...Object.entries(openProviderCircuits).map(
            ([prov, info]) => h(
              "span",
              { key: `prov-${prov}`, className: "nm-pill nm-num", "data-tone": "err", title: info.reason },
              `Provedor ${prov} (${Math.round(info.remaining_sec)}s)`
            )
          ),
          ...Object.entries(openModelCircuits).map(
            ([mod, info]) => h(
              "span",
              { key: `mod-${mod}`, className: "nm-pill nm-num", "data-tone": "warn", title: info.reason },
              `${mod} (${Math.round(info.remaining_sec)}s)`
            )
          )
        )
      ),
      // 3.5 Cobertura das 4 APIs
      (health == null ? void 0 : health.discovery_report) && h(
        "div",
        {
          className: "nm-surface",
          style: {
            padding: "10px 14px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "8px",
            fontSize: "11.5px"
          }
        },
        h(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          h("span", { style: { fontWeight: 600, color: "var(--nm-fg)" } }, "Cobertura 4 APIs:"),
          ...(health.discovery_report.apis || []).map(
            (a) => h(
              "span",
              {
                key: a.provider,
                className: "nm-pill nm-num",
                "data-tone": (a.approvedCount || 0) > 0 ? "ok" : a.online ? void 0 : "err",
                style: { fontSize: "10.5px" }
              },
              `${a.platform}: ${a.approvedCount ?? 0} aprov. / ${a.rawCount} cat.`
            )
          )
        ),
        h(
          "span",
          { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
          `${health.discovery_report.autoApprovedCount ?? 0} auto, ${health.discovery_report.vipApprovedCount ?? 0} VIP (${formatShortTime(health.discovery_report.updatedAt)})`
        )
      ),
      // 4. Escadas Ativas por Tier (com Editor Manual de API + Modelo + Posição)
      h(
        "div",
        {
          className: "nm-surface",
          "data-tier-ladder-editor": "true",
          style: { padding: "12px 14px", display: "flex", flexDirection: "column", gap: "10px" }
        },
        h(
          "div",
          { style: { display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "6px" } },
          h(
            "span",
            { style: { fontSize: "13px", fontWeight: 600, color: "var(--nm-fg)" } },
            "Escadas de Failover por Tier (model-control-plane.json)"
          ),
          h(
            "span",
            { style: { fontSize: "11px", color: "var(--nm-muted)" } },
            "Clique em Editar em qualquer tier para escolher API, modelo e posição (#1 ao último)"
          )
        ),
        h(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: "8px" } },
          TIER_DISPLAY.map((tier) => {
            var _a;
            const ladder = ((_a = health == null ? void 0 : health.tierFallbackGroups) == null ? void 0 : _a[tier.groupKey]) || [];
            const probe = tierProbes[tier.alias];
            const isTesting = testingTier === tier.alias;
            const isEditing = editingTier === tier.groupKey;
            const isManual = manualTierGroups.has(tier.groupKey);
            const isSaving = savingTier === tier.groupKey;
            return h(
              "div",
              {
                key: tier.alias,
                style: {
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  backgroundColor: "var(--surface-inset, var(--nm-inset))",
                  border: `1px solid ${isEditing ? "var(--nm-primary)" : "var(--border-primary, var(--nm-border))"}`
                }
              },
              // Linha principal do Tier
              h(
                "div",
                {
                  style: {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "10px"
                  }
                },
                h(
                  "div",
                  { style: { display: "flex", flexDirection: "column", gap: "6px", minWidth: "240px", flex: 1 } },
                  h(
                    "div",
                    { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
                    h(
                      "code",
                      { className: "nm-mono", style: { fontSize: "12px", fontWeight: 600, color: "var(--nm-fg)" } },
                      tier.alias
                    ),
                    h("span", { style: { fontSize: "11px", color: "var(--nm-muted)" } }, tier.label),
                    tier.badge && h(
                      "span",
                      { className: "nm-pill", "data-tone": "accent", style: { fontSize: "10px" } },
                      tier.badge
                    ),
                    isManual && h(
                      "span",
                      { className: "nm-pill", "data-tone": "ok", style: { fontSize: "10px" } },
                      "Ordem Manual"
                    )
                  ),
                  h(
                    "div",
                    { style: { display: "flex", gap: "6px", flexWrap: "wrap" } },
                    ladder.length === 0 ? h("span", { style: { fontSize: "11px", color: "var(--nm-muted)" } }, "Aguardando Control Plane...") : ladder.slice(0, 8).map((item, idx) => {
                      const modOpen = Boolean(openModelCircuits[item.model.toLowerCase()]);
                      const provOpen = Boolean(openProviderCircuits[item.provider.toLowerCase()]);
                      const tone = modOpen || provOpen ? "warn" : idx === 0 ? "ok" : void 0;
                      return h(
                        "span",
                        {
                          key: `${tier.alias}-${item.provider}-${item.model}-${idx}`,
                          className: "nm-pill nm-mono",
                          "data-tone": tone,
                          style: {
                            fontSize: "10.5px",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            padding: isEditing ? "2px 6px" : void 0
                          },
                          title: `API: ${item.provider}${modOpen ? " (circuito modelo aberto)" : provOpen ? " (circuito provedor aberto)" : ""}`
                        },
                        h("span", null, `#${idx + 1} ${item.model}`),
                        h(
                          "span",
                          { style: { opacity: 0.72, fontSize: "9.5px" } },
                          `(${providerShortLabel(item.provider)})`
                        ),
                        isEditing && h(
                          "span",
                          { style: { display: "inline-flex", alignItems: "center", gap: "2px", marginLeft: "3px" } },
                          h(
                            "button",
                            {
                              type: "button",
                              disabled: isSaving || idx === 0,
                              onClick: () => void handleMoveModel(tier.groupKey, ladder, idx, -1),
                              title: "Subir colocação",
                              style: {
                                background: "transparent",
                                border: "none",
                                color: "inherit",
                                cursor: idx === 0 ? "default" : "pointer",
                                opacity: idx === 0 ? 0.3 : 0.9,
                                padding: "0 2px",
                                fontSize: "10px"
                              }
                            },
                            "◀"
                          ),
                          h(
                            "button",
                            {
                              type: "button",
                              disabled: isSaving || idx === ladder.length - 1,
                              onClick: () => void handleMoveModel(tier.groupKey, ladder, idx, 1),
                              title: "Descer colocação",
                              style: {
                                background: "transparent",
                                border: "none",
                                color: "inherit",
                                cursor: idx === ladder.length - 1 ? "default" : "pointer",
                                opacity: idx === ladder.length - 1 ? 0.3 : 0.9,
                                padding: "0 2px",
                                fontSize: "10px"
                              }
                            },
                            "▶"
                          ),
                          h(
                            "button",
                            {
                              type: "button",
                              disabled: isSaving,
                              onClick: () => void handleRemoveModel(tier.groupKey, ladder, idx),
                              title: "Remover deste tier",
                              style: {
                                background: "transparent",
                                border: "none",
                                color: "var(--nm-danger)",
                                cursor: "pointer",
                                padding: "0 2px",
                                fontSize: "11px",
                                fontWeight: 700
                              }
                            },
                            "×"
                          )
                        )
                      );
                    })
                  )
                ),
                h(
                  "div",
                  { style: { display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" } },
                  probe && h(
                    "span",
                    {
                      className: "nm-pill nm-num",
                      "data-tone": probe.ok ? "ok" : "err",
                      style: { fontSize: "10.5px" }
                    },
                    probe.ok ? `${probe.actualModel || "OK"} (hop ${probe.hop}, ${probe.latencyMs}ms)` : `HTTP ${probe.status || "erro"}`
                  ),
                  isManual && h(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      "data-variant": "ghost",
                      disabled: isSaving,
                      onClick: () => void handleClearManualTier(tier.groupKey),
                      style: { fontSize: "10.5px", padding: "4px 8px" }
                    },
                    "Voltar p/ Auto"
                  ),
                  h(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      "data-variant": isEditing ? "primary" : void 0,
                      onClick: () => setEditingTier(isEditing ? null : tier.groupKey),
                      style: { fontSize: "11px", padding: "4px 10px" }
                    },
                    isEditing ? "Concluir" : "Editar"
                  ),
                  h(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      disabled: !isOnline || isTesting,
                      onClick: () => void handleProbeTier(tier.alias),
                      style: { fontSize: "11px", padding: "4px 10px" }
                    },
                    isTesting ? "Testando..." : "Testar"
                  )
                )
              ),
              // Painel Inline de Adição (API + Modelo + Posição) quando o Tier está em edição
              isEditing && h(
                "div",
                {
                  style: {
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: "8px",
                    paddingTop: "8px",
                    borderTop: "1px dashed var(--border-primary, var(--nm-border))"
                  }
                },
                h(
                  "select",
                  {
                    className: "nm-select",
                    value: draftApi,
                    onChange: (e) => setDraftApi(String(e.target.value)),
                    title: "API / Provedor",
                    style: {
                      backgroundColor: "var(--bg-panel, var(--nm-surface))",
                      border: "1px solid var(--border-primary, var(--nm-border))",
                      color: "var(--text-primary, var(--nm-fg))",
                      borderRadius: "6px",
                      padding: "5px 8px",
                      fontSize: "11.5px"
                    }
                  },
                  API_PROVIDERS.map((ap) => h("option", { key: ap.id, value: ap.id }, ap.label))
                ),
                h(
                  "select",
                  {
                    className: "nm-select",
                    value: draftModel,
                    onChange: (e) => setDraftModel(String(e.target.value)),
                    title: "Modelo do catálogo desta API",
                    style: {
                      backgroundColor: "var(--bg-panel, var(--nm-surface))",
                      border: "1px solid var(--border-primary, var(--nm-border))",
                      color: "var(--text-primary, var(--nm-fg))",
                      borderRadius: "6px",
                      padding: "5px 8px",
                      fontSize: "11.5px",
                      minWidth: "220px",
                      maxWidth: "320px"
                    }
                  },
                  modelsForDraftApi.map((mid) => h("option", { key: mid, value: mid }, mid))
                ),
                h("input", {
                  type: "text",
                  className: "nm-input",
                  placeholder: "ou digite ID exato do modelo...",
                  value: draftCustomModel,
                  onChange: (e) => setDraftCustomModel(String(e.target.value)),
                  style: {
                    backgroundColor: "var(--bg-panel, var(--nm-surface))",
                    border: "1px solid var(--border-primary, var(--nm-border))",
                    color: "var(--text-primary, var(--nm-fg))",
                    borderRadius: "6px",
                    padding: "5px 8px",
                    fontSize: "11.5px",
                    width: "190px"
                  }
                }),
                h(
                  "select",
                  {
                    className: "nm-select",
                    value: draftPosition,
                    onChange: (e) => setDraftPosition(String(e.target.value)),
                    title: "Posição na escada",
                    style: {
                      backgroundColor: "var(--bg-panel, var(--nm-surface))",
                      border: "1px solid var(--border-primary, var(--nm-border))",
                      color: "var(--text-primary, var(--nm-fg))",
                      borderRadius: "6px",
                      padding: "5px 8px",
                      fontSize: "11.5px"
                    }
                  },
                  [
                    { v: "0", label: "#1 (Primeiro)" },
                    ...Array.from({ length: Math.max(4, ladder.length) }, (_, i) => ({
                      v: String(i + 1),
                      label: `#${i + 2}`
                    })),
                    { v: "last", label: "Último" }
                  ].map((opt) => h("option", { key: opt.v, value: opt.v }, opt.label))
                ),
                h(
                  "button",
                  {
                    type: "button",
                    className: "nm-btn",
                    "data-variant": "primary",
                    disabled: isSaving,
                    onClick: () => void handleAddModelToTier(tier.groupKey, ladder),
                    style: { fontSize: "11px", padding: "5px 12px" }
                  },
                  isSaving ? "Salvando..." : "+ Adicionar na Posição"
                )
              )
            );
          })
        )
      ),
      // 5. Telemetria Recente (Últimas Requisições)
      h(
        "div",
        {
          className: "nm-surface",
          style: { padding: "12px 14px", display: "flex", flexDirection: "column", gap: "8px" }
        },
        h(
          "div",
          { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
          h(
            "span",
            { style: { fontSize: "13px", fontWeight: 600, color: "var(--nm-fg)" } },
            "Últimas Requisições no Roteador"
          ),
          absorbedEntries.length > 0 && h(
            "span",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `Erros absorvidos: ${absorbedEntries.slice(0, 3).map(([k, v]) => `${k} (${v}×)`).join(", ")}`
          )
        ),
        ((metrics == null ? void 0 : metrics.recent_events) || []).length === 0 ? h(
          "div",
          { style: { fontSize: "12px", color: "var(--nm-muted)", padding: "12px 0" } },
          "Nenhuma requisição registrada ainda em router-telemetry.jsonl."
        ) : h(
          "div",
          { style: { overflowX: "auto" } },
          h(
            "table",
            { style: { width: "100%", borderCollapse: "collapse", fontSize: "12px" } },
            h(
              "thead",
              null,
              h(
                "tr",
                { style: { textAlign: "left", color: "var(--nm-muted)", borderBottom: "1px solid var(--border-primary, var(--nm-border))" } },
                ["Hora", "Tier", "Modelo real", "Provedor", "Hop", "Estado", "Latência"].map(
                  (col) => h("th", { key: col, style: { padding: "6px 8px", fontWeight: 500 } }, col)
                )
              )
            ),
            h(
              "tbody",
              null,
              ((metrics == null ? void 0 : metrics.recent_events) || []).slice(0, 15).map(
                (ev, idx) => h(
                  "tr",
                  {
                    key: `${ev.ts}-${idx}`,
                    style: { borderBottom: "1px solid var(--border-primary, var(--nm-border))" }
                  },
                  h("td", { className: "nm-num", style: { padding: "6px 8px", color: "var(--nm-muted)" } }, formatShortTime(ev.ts)),
                  h("td", { className: "nm-mono", style: { padding: "6px 8px", color: "var(--nm-fg)" } }, ev.requested_model),
                  h("td", { className: "nm-mono", style: { padding: "6px 8px", color: "var(--nm-fg-secondary)" } }, ev.actual_model || "—"),
                  h("td", { style: { padding: "6px 8px", color: "var(--nm-muted)" } }, ev.provider || "—"),
                  h(
                    "td",
                    { style: { padding: "6px 8px" } },
                    h(
                      "span",
                      {
                        className: "nm-pill nm-num",
                        "data-tone": ev.hop > 0 ? "warn" : "ok",
                        style: { fontSize: "10.5px" }
                      },
                      ev.sticky_attempt && ev.sticky_attempt > 0 ? `sticky #${ev.sticky_attempt}` : `hop ${ev.hop}`
                    )
                  ),
                  h(
                    "td",
                    { style: { padding: "6px 8px" } },
                    h(
                      "span",
                      {
                        className: "nm-pill nm-num",
                        "data-tone": ev.status === 200 ? "ok" : "err",
                        style: { fontSize: "10.5px" }
                      },
                      String(ev.status)
                    )
                  ),
                  h(
                    "td",
                    { className: "nm-num", style: { padding: "6px 8px", color: "var(--nm-muted)" } },
                    `${ev.latency_ms}ms`
                  )
                )
              )
            )
          )
        )
      )
    );
  };
}
const CHANNEL_MONITOR_DEFAULT_BASE_URL = "https://nexusmind.digital/api/v1";
const CHANNEL_MONITOR_CACHE_PREFIX = "nexusmind_channel_monitor_v2_cache:";
const CHANNEL_MONITOR_RANGES = [
  { value: "90m", label: "90 min" },
  { value: "24h", label: "24 h" },
  { value: "7d", label: "7 dias" },
  { value: "30d", label: "30 dias" }
];
function buildChannelMonitorQuery(filter, groupBy) {
  const params = new URLSearchParams();
  if (filter == null ? void 0 : filter.range) {
    params.set("range", filter.range);
  }
  if ((filter == null ? void 0 : filter.platforms) && filter.platforms.length > 0) {
    const clean = filter.platforms.map((p) => p.trim()).filter(Boolean);
    if (clean.length > 0) params.set("platform", clean.join(","));
  }
  if ((filter == null ? void 0 : filter.models) && filter.models.length > 0) {
    const clean = filter.models.map((m) => m.trim()).filter(Boolean);
    if (clean.length > 0) params.set("model", clean.join(","));
  }
  if ((filter == null ? void 0 : filter.group_ids) && filter.group_ids.length > 0) {
    const clean = filter.group_ids.filter((id) => Number.isInteger(id) && id > 0);
    if (clean.length > 0) params.set("group_id", clean.join(","));
  }
  if (groupBy) {
    params.set("group_by", groupBy);
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}
function readCache(cacheKey) {
  var _a, _b;
  try {
    const raw = (_b = (_a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _a.getItem) == null ? void 0 : _b.call(_a, cacheKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && "data" in parsed && typeof parsed.fetched_at === "string") {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}
function writeCache(cacheKey, data, fetchedAt) {
  var _a, _b;
  try {
    (_b = (_a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _a.setItem) == null ? void 0 : _b.call(
      _a,
      cacheKey,
      JSON.stringify({ data, fetched_at: fetchedAt })
    );
  } catch {
  }
}
function unwrapSub2ApiPayload(rawBody) {
  if (!rawBody || !rawBody.trim()) {
    return { ok: false, error: "Resposta vazia do gateway" };
  }
  let parsed;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return { ok: false, error: "JSON inválido retornado pelo gateway" };
  }
  if (parsed && typeof parsed === "object" && "code" in parsed) {
    if (parsed.code !== 0) {
      const msg = parsed.message || parsed.reason || `Erro API (code=${parsed.code})`;
      return { ok: false, error: String(msg) };
    }
    return { ok: true, data: parsed.data };
  }
  return { ok: true, data: parsed };
}
async function requestChannelMonitorEndpoint(ctx, token, endpoint, query, isEmpty, opts) {
  var _a;
  const nowIso = ((opts == null ? void 0 : opts.now) ? opts.now() : /* @__PURE__ */ new Date()).toISOString();
  const baseUrl = ((opts == null ? void 0 : opts.baseUrl) || CHANNEL_MONITOR_DEFAULT_BASE_URL).replace(/\/+$/, "");
  const url = `${baseUrl}/channel-monitor-v2/${endpoint}${query}`;
  const useCache = (opts == null ? void 0 : opts.useCache) !== false;
  const cacheKey = `${CHANNEL_MONITOR_CACHE_PREFIX}${endpoint}${query}`;
  const fallbackStaleOrError = (errorMsg, httpStatus) => {
    if (useCache) {
      const cached = readCache(cacheKey);
      if (cached && cached.data !== null && cached.data !== void 0) {
        return {
          status: "stale",
          data: cached.data,
          fetched_at: cached.fetched_at,
          http_status: httpStatus,
          error: errorMsg,
          source: "cache"
        };
      }
    }
    return {
      status: "error",
      data: null,
      fetched_at: nowIso,
      http_status: httpStatus,
      error: errorMsg,
      source: "none"
    };
  };
  const cleanToken = String(token || "").trim();
  if (!cleanToken) {
    return fallbackStaleOrError("Token de autenticação ausente");
  }
  const host = ctx == null ? void 0 : ctx.host;
  if (!host || typeof host.request !== "function") {
    return fallbackStaleOrError("ctx.host.request indisponível neste runtime");
  }
  try {
    const res = await host.request({
      url,
      method: "GET",
      headers: {
        Authorization: `Bearer ${cleanToken}`,
        Accept: "application/json",
        "User-Agent": "BuzzDesktop/NexusMindQualityV2"
      },
      timeoutMs: (opts == null ? void 0 : opts.timeoutMs) ?? 12e3
    });
    const httpStatus = Number((res == null ? void 0 : res.status) || 0);
    const bodyText = typeof (res == null ? void 0 : res.body) === "string" ? res.body : "";
    if (httpStatus < 200 || httpStatus >= 300) {
      let apiMsg = `HTTP ${httpStatus || "ERR"}`;
      try {
        const errJson = bodyText ? JSON.parse(bodyText) : null;
        const detail = (errJson == null ? void 0 : errJson.message) || ((_a = errJson == null ? void 0 : errJson.error) == null ? void 0 : _a.message) || (errJson == null ? void 0 : errJson.reason);
        if (detail) apiMsg = `HTTP ${httpStatus}: ${String(detail)}`;
      } catch {
      }
      return fallbackStaleOrError(apiMsg, httpStatus || void 0);
    }
    const unwrapped = unwrapSub2ApiPayload(bodyText);
    if (!unwrapped.ok) {
      return fallbackStaleOrError(unwrapped.error, httpStatus);
    }
    const payload = unwrapped.data;
    if (payload === null || payload === void 0 || isEmpty(payload)) {
      return {
        status: "empty",
        data: payload ?? null,
        fetched_at: nowIso,
        http_status: httpStatus,
        source: "channel-monitor-v2"
      };
    }
    if (useCache) {
      writeCache(cacheKey, payload, nowIso);
    }
    return {
      status: "live",
      data: payload,
      fetched_at: nowIso,
      http_status: httpStatus,
      source: "channel-monitor-v2"
    };
  } catch (err) {
    const msg = (err == null ? void 0 : err.message) ? String(err.message) : String(err || "Falha de rede");
    return fallbackStaleOrError(msg);
  }
}
function isSnapshotEmpty(s) {
  var _a, _b, _c, _d, _e, _f;
  if (!s || typeof s !== "object") return true;
  const hasTrend = Array.isArray(s.trend) && s.trend.length > 0;
  const m = s.metrics;
  const hasRates = typeof (m == null ? void 0 : m.success_rate) === "number" && (m.success_rate > 0 || typeof m.error_rate === "number" && m.error_rate > 0);
  const hasLatency = ((_a = m == null ? void 0 : m.ttft) == null ? void 0 : _a.p50_ms) !== null && ((_b = m == null ? void 0 : m.ttft) == null ? void 0 : _b.p50_ms) !== void 0 || ((_c = m == null ? void 0 : m.duration) == null ? void 0 : _c.p50_ms) !== null && ((_d = m == null ? void 0 : m.duration) == null ? void 0 : _d.p50_ms) !== void 0;
  const hasHealthScore = ((_e = s.health) == null ? void 0 : _e.score) !== null && ((_f = s.health) == null ? void 0 : _f.score) !== void 0;
  return !hasTrend && !hasRates && !hasLatency && !hasHealthScore;
}
async function fetchChannelMonitorDimensions(ctx, token, filter, opts) {
  const query = buildChannelMonitorQuery(filter);
  return requestChannelMonitorEndpoint(
    ctx,
    token,
    "dimensions",
    query,
    (d) => (!Array.isArray(d == null ? void 0 : d.platforms) || d.platforms.length === 0) && (!Array.isArray(d == null ? void 0 : d.groups) || d.groups.length === 0) && (!Array.isArray(d == null ? void 0 : d.models) || d.models.length === 0),
    opts
  );
}
async function fetchChannelMonitorSnapshot(ctx, token, filter, opts) {
  const query = buildChannelMonitorQuery(filter);
  return requestChannelMonitorEndpoint(
    ctx,
    token,
    "snapshot",
    query,
    isSnapshotEmpty,
    opts
  );
}
async function fetchChannelMonitorModels(ctx, token, filter, opts) {
  const query = buildChannelMonitorQuery(filter);
  return requestChannelMonitorEndpoint(
    ctx,
    token,
    "models",
    query,
    (list) => !Array.isArray(list == null ? void 0 : list.items) || list.items.length === 0,
    opts
  );
}
async function fetchChannelMonitorMatrix(ctx, token, filter, groupBy = "platform_model", opts) {
  const query = buildChannelMonitorQuery(filter, groupBy);
  return requestChannelMonitorEndpoint(
    ctx,
    token,
    "matrix",
    query,
    (m) => !Array.isArray(m == null ? void 0 : m.items) || m.items.length === 0,
    opts
  );
}
async function fetchChannelMonitorErrors(ctx, token, filter, opts) {
  const query = buildChannelMonitorQuery(filter);
  return requestChannelMonitorEndpoint(
    ctx,
    token,
    "errors",
    query,
    (list) => !Array.isArray(list == null ? void 0 : list.items) || list.items.length === 0,
    opts
  );
}
async function fetchChannelMonitorBundle(ctx, token, filter, groupBy = "platform_model", opts) {
  if (isMcpToken(token)) {
    const nowIso = ((opts == null ? void 0 : opts.now) ? opts.now() : /* @__PURE__ */ new Date()).toISOString();
    const empty = { status: "empty", data: null, fetched_at: nowIso, source: "none" };
    return { dimensions: empty, snapshot: empty, models: empty, matrix: empty, errors: empty };
  }
  const [dimensions, snapshot, models, matrix, errors] = await Promise.all([
    fetchChannelMonitorDimensions(ctx, token, filter, opts),
    fetchChannelMonitorSnapshot(ctx, token, filter, opts),
    fetchChannelMonitorModels(ctx, token, filter, opts),
    fetchChannelMonitorMatrix(ctx, token, filter, groupBy, opts),
    fetchChannelMonitorErrors(ctx, token, filter, opts)
  ]);
  return { dimensions, snapshot, models, matrix, errors };
}
function rateToPercent(rate) {
  if (typeof rate !== "number" || !Number.isFinite(rate)) return null;
  const pct = rate <= 1 && rate >= 0 ? rate * 100 : rate;
  return Math.max(0, Math.min(100, pct));
}
function formatAvailabilityPct(successRate) {
  const pct = rateToPercent(successRate);
  if (pct === null) return "—";
  return `${pct.toFixed(1)}%`;
}
function formatErrorRatePct(errorRate) {
  const pct = rateToPercent(errorRate);
  if (pct === null) return "—";
  return `${pct.toFixed(2)}%`;
}
function formatLatencyMs(ms) {
  if (typeof ms !== "number" || !Number.isFinite(ms)) return "—";
  if (ms >= 1e3) return `${(ms / 1e3).toFixed(2)}s`;
  return `${Math.round(ms)}ms`;
}
function formatRelativeAge$1(isoTimestamp, nowMs = Date.now()) {
  if (!isoTimestamp) return "—";
  const parsed = Date.parse(isoTimestamp);
  if (!Number.isFinite(parsed)) return "—";
  const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1e3));
  if (diffSec < 10) return "agora";
  if (diffSec < 60) return `há ${diffSec}s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `há ${diffMin}min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `há ${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  return `há ${diffDays}d`;
}
function mergeModelsWithQualityBench(monitorRows, qualityBench) {
  var _a, _b, _c, _d, _e, _f;
  const benchMap = qualityBench || {};
  const benchByLower = /* @__PURE__ */ new Map();
  for (const [k, v] of Object.entries(benchMap)) {
    if (v && v.model) {
      benchByLower.set(k.toLowerCase(), v);
      benchByLower.set(v.model.toLowerCase(), v);
    }
  }
  const matchedBenchModels = /* @__PURE__ */ new Set();
  const rows = [];
  for (const row of monitorRows || []) {
    if (!(row == null ? void 0 : row.model)) continue;
    const exactBench = benchMap[row.model] || benchByLower.get(row.model.toLowerCase()) || null;
    if (exactBench == null ? void 0 : exactBench.model) {
      matchedBenchModels.add(exactBench.model.toLowerCase());
    }
    const m = row.metrics;
    const hasRates = typeof (m == null ? void 0 : m.success_rate) === "number" && (m.success_rate > 0 || typeof m.error_rate === "number" && m.error_rate > 0 || m.request_count > 0);
    rows.push({
      key: `${row.platform || "unknown"}::${row.model}`,
      platform: row.platform || "—",
      model: row.model,
      availabilityPct: hasRates ? rateToPercent(m.success_rate) : null,
      errorRatePct: hasRates ? rateToPercent(m.error_rate) : null,
      ttftP50Ms: typeof ((_a = m == null ? void 0 : m.ttft) == null ? void 0 : _a.p50_ms) === "number" ? m.ttft.p50_ms : null,
      ttftP95Ms: typeof ((_b = m == null ? void 0 : m.ttft) == null ? void 0 : _b.p95_ms) === "number" ? m.ttft.p95_ms : null,
      durationP50Ms: typeof ((_c = m == null ? void 0 : m.duration) == null ? void 0 : _c.p50_ms) === "number" ? m.duration.p50_ms : null,
      durationP95Ms: typeof ((_d = m == null ? void 0 : m.duration) == null ? void 0 : _d.p95_ms) === "number" ? m.duration.p95_ms : null,
      healthBand: ((_e = row.health) == null ? void 0 : _e.overall) || "unknown",
      healthScore: typeof ((_f = row.health) == null ? void 0 : _f.score) === "number" ? row.health.score : null,
      hasGatewayData: true,
      bench: exactBench
    });
  }
  for (const bench of Object.values(benchMap)) {
    if (!(bench == null ? void 0 : bench.model)) continue;
    if (matchedBenchModels.has(bench.model.toLowerCase())) continue;
    rows.push({
      key: `bench::${bench.model}`,
      platform: bench.group ? bench.group.replace(/^nexusmind_/, "") : "local",
      model: bench.model,
      availabilityPct: null,
      errorRatePct: null,
      ttftP50Ms: null,
      ttftP95Ms: null,
      durationP50Ms: null,
      durationP95Ms: null,
      healthBand: "unknown",
      healthScore: null,
      hasGatewayData: false,
      bench
    });
  }
  return rows;
}
function formatMatrixChannelLabel(row) {
  const platform = row.platform || "unknown";
  if (row.group_name) return `${platform} · ${row.group_name}`;
  if (row.group_id) return `${platform} #${row.group_id}`;
  return platform;
}
function buildChannelModelMatrixGrid(matrix) {
  const channelSet = /* @__PURE__ */ new Set();
  const modelSet = /* @__PURE__ */ new Set();
  const cells = {};
  for (const item of (matrix == null ? void 0 : matrix.items) || []) {
    const channel = formatMatrixChannelLabel(item);
    const model = item.model || "(todos)";
    channelSet.add(channel);
    modelSet.add(model);
    if (!cells[channel]) cells[channel] = {};
    cells[channel][model] = item;
  }
  return {
    channels: Array.from(channelSet).sort((a, b) => a.localeCompare(b)),
    models: Array.from(modelSet).sort((a, b) => a.localeCompare(b)),
    cells
  };
}
const SEMANTIC_COLORS = {
  ok: "#22c55e",
  warn: "#f59e0b",
  error: "#ef4444"
};
function healthToTone(band) {
  const b = String(band || "").toLowerCase();
  if (b === "healthy" || b === "ok") return "ok";
  if (b === "warning" || b === "degraded") return "warn";
  if (b === "critical" || b === "error") return "error";
  return "neutral";
}
function healthLabelPt(band) {
  const b = String(band || "").toLowerCase();
  if (b === "healthy" || b === "ok") return "Saudável";
  if (b === "warning" || b === "degraded") return "Alerta";
  if (b === "critical" || b === "error") return "Crítico";
  return "Sem amostra";
}
function statusToTone(status) {
  if (status === "live") return "ok";
  if (status === "stale") return "warn";
  if (status === "error") return "error";
  return "neutral";
}
function statusLabelPt(status) {
  if (status === "live") return "Ao vivo";
  if (status === "stale") return "Desatualizado";
  if (status === "error") return "Erro";
  return "Sem dados";
}
function toneColor(tone) {
  if (tone === "ok") return SEMANTIC_COLORS.ok;
  if (tone === "warn") return SEMANTIC_COLORS.warn;
  if (tone === "error") return SEMANTIC_COLORS.error;
  return "var(--text-secondary)";
}
const BASE_CARD_STYLE = {
  backgroundColor: "var(--bg-panel)",
  border: "1px solid var(--border-primary)",
  borderRadius: "16px",
  padding: "12px 14px",
  fontFamily: "inherit"
};
const TABULAR_STYLE = {
  fontVariantNumeric: "tabular-nums",
  fontFamily: "inherit"
};
function resolveAggregateStatus(bundle) {
  if (!bundle) return { status: "empty", fetched_at: null };
  const primary = [
    bundle.models,
    bundle.snapshot,
    bundle.matrix,
    bundle.errors
  ];
  const liveItem = primary.find((s) => s.status === "live");
  if (liveItem) {
    return { status: "live", fetched_at: liveItem.fetched_at, http_status: liveItem.http_status };
  }
  const staleItem = primary.find((s) => s.status === "stale");
  if (staleItem) {
    return {
      status: "stale",
      fetched_at: staleItem.fetched_at,
      error: staleItem.error,
      http_status: staleItem.http_status
    };
  }
  const errItem = primary.find((s) => s.status === "error");
  if (errItem) {
    return {
      status: "error",
      fetched_at: errItem.fetched_at,
      error: errItem.error,
      http_status: errItem.http_status
    };
  }
  return { status: "empty", fetched_at: bundle.models.fetched_at || bundle.snapshot.fetched_at };
}
function createQualityTabComponent(ctx) {
  const React = ctx.react;
  const h = React.createElement;
  function SemanticBadge(props) {
    const color = toneColor(props.tone);
    return h(
      "span",
      {
        title: props.title,
        style: {
          display: "inline-flex",
          alignItems: "center",
          gap: "5px",
          padding: "2px 8px",
          borderRadius: "999px",
          fontSize: "11px",
          fontWeight: 600,
          lineHeight: "16px",
          color,
          backgroundColor: "var(--affordance-subtle)",
          border: `1px solid ${props.tone === "neutral" ? "var(--border-primary)" : color}`,
          whiteSpace: "nowrap",
          ...TABULAR_STYLE
        }
      },
      h("span", {
        style: {
          width: "6px",
          height: "6px",
          borderRadius: "50%",
          backgroundColor: color,
          flexShrink: 0
        }
      }),
      props.label
    );
  }
  function QualityStatusBar(props) {
    const { aggStatus } = props;
    const tone = statusToTone(aggStatus.status);
    return h(
      "div",
      {
        "data-quality-status-bar": "true",
        className: "ui-card",
        style: {
          ...BASE_CARD_STYLE,
          display: "flex",
          flexDirection: "column",
          gap: "10px"
        }
      },
      h(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px"
          }
        },
        h(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          h(
            "span",
            { style: { fontSize: "14px", fontWeight: 600, color: "var(--text-primary)" } },
            "Qualidade do gateway"
          ),
          h(SemanticBadge, {
            tone,
            label: statusLabelPt(aggStatus.status),
            title: aggStatus.error || "Fonte: /api/v1/channel-monitor-v2"
          }),
          h(
            "span",
            {
              "data-quality-summary-meta": "true",
              title: "Fonte: /api/v1/channel-monitor-v2",
              style: {
                fontSize: "11.5px",
                color: "var(--text-secondary)",
                ...TABULAR_STYLE
              }
            },
            `${props.measuredCount} ${props.measuredCount === 1 ? "modelo medido" : "modelos medidos"}, última medição ${props.lastMeasuredIso ? formatRelativeAge$1(props.lastMeasuredIso) : "nunca"}, ${props.approvedCount} aprovados e ${props.rejectedCount} reprovados`
          )
        ),
        h(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" } },
          h(
            "div",
            {
              role: "group",
              "aria-label": "Período",
              style: {
                display: "inline-flex",
                flexWrap: "nowrap",
                overflowX: "auto",
                maxWidth: "100%",
                backgroundColor: "var(--surface-inset)",
                border: "1px solid var(--border-primary)",
                borderRadius: "8px",
                padding: "2px",
                gap: "2px"
              }
            },
            CHANNEL_MONITOR_RANGES.map((opt) => {
              const active = props.range === opt.value;
              return h(
                "button",
                {
                  key: opt.value,
                  type: "button",
                  "data-range": opt.value,
                  "data-active": active ? "true" : "false",
                  onClick: () => props.onChangeRange(opt.value),
                  style: {
                    fontFamily: "inherit",
                    fontSize: "11px",
                    fontWeight: active ? 600 : 500,
                    padding: "4px 8px",
                    borderRadius: "6px",
                    border: "none",
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                    backgroundColor: active ? "var(--affordance-selected)" : "transparent",
                    color: active ? "var(--text-primary)" : "var(--text-secondary)"
                  }
                },
                opt.label
              );
            })
          ),
          props.platforms.length > 0 && h(
            "select",
            {
              "aria-label": "Filtrar plataforma",
              value: props.platform,
              onChange: (e) => props.onChangePlatform(String(e.target.value)),
              style: {
                fontFamily: "inherit",
                fontSize: "11px",
                padding: "5px 8px",
                borderRadius: "8px",
                backgroundColor: "var(--surface-inset)",
                color: "var(--text-primary)",
                border: "1px solid var(--border-primary)"
              }
            },
            h("option", { value: "all" }, "Todas plataformas"),
            props.platforms.map(
              (p) => h("option", { key: p.value, value: p.value }, p.label || p.value)
            )
          ),
          h(
            "button",
            {
              type: "button",
              "data-quality-measure-now": "true",
              disabled: props.measuring || props.loading,
              onClick: props.onMeasureNow,
              style: {
                fontFamily: "inherit",
                fontSize: "11.5px",
                fontWeight: 600,
                padding: "5px 11px",
                borderRadius: "8px",
                border: "1px solid var(--affordance-accent-prominent, var(--border-primary))",
                backgroundColor: "var(--affordance-accent-prominent, var(--affordance-selected))",
                color: "var(--text-on-accent, var(--text-primary))",
                cursor: props.measuring || props.loading ? "not-allowed" : "pointer",
                opacity: props.measuring || props.loading ? 0.65 : 1,
                whiteSpace: "nowrap"
              }
            },
            props.measuring ? props.measureProgress || "Medindo..." : "Medir agora"
          ),
          h(
            "button",
            {
              type: "button",
              disabled: props.loading || props.measuring,
              onClick: props.onRefresh,
              style: {
                fontFamily: "inherit",
                fontSize: "11px",
                fontWeight: 500,
                padding: "5px 10px",
                borderRadius: "8px",
                border: "1px solid var(--border-primary)",
                backgroundColor: "var(--affordance-subtle)",
                color: "var(--text-primary)",
                cursor: props.loading || props.measuring ? "not-allowed" : "pointer"
              }
            },
            props.loading ? "Atualizando..." : "Atualizar"
          )
        )
      ),
      aggStatus.error && h(
        "div",
        {
          "data-quality-error-banner": "true",
          style: {
            fontSize: "11.5px",
            color: aggStatus.status === "stale" ? SEMANTIC_COLORS.warn : SEMANTIC_COLORS.error,
            backgroundColor: "var(--surface-inset)",
            border: `1px solid ${aggStatus.status === "stale" ? SEMANTIC_COLORS.warn : SEMANTIC_COLORS.error}`,
            borderRadius: "8px",
            padding: "7px 10px"
          }
        },
        aggStatus.status === "stale" ? `Exibindo último snapshot em cache (${formatRelativeAge$1(aggStatus.fetched_at)}) — falha ao atualizar: ${aggStatus.error}` : `Não foi possível carregar channel-monitor-v2: ${aggStatus.error}`
      )
    );
  }
  function QualityKpiStrip(props) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i;
    const snap = (_a = props.snapshot) == null ? void 0 : _a.data;
    const m = snap == null ? void 0 : snap.metrics;
    const hlt = snap == null ? void 0 : snap.health;
    const hasRates = Boolean(m) && typeof (m == null ? void 0 : m.success_rate) === "number" && (m.success_rate > 0 || typeof m.error_rate === "number" && m.error_rate > 0 || m.request_count > 0);
    const tiles = [
      {
        label: "Disponibilidade",
        value: hasRates ? formatAvailabilityPct(m == null ? void 0 : m.success_rate) : "—",
        sub: hasRates ? `Erro: ${formatErrorRatePct(m == null ? void 0 : m.error_rate)}` : "Sem amostras no período",
        tone: healthToTone(hlt == null ? void 0 : hlt.error_rate)
      },
      {
        label: "TTFT p50 / p95",
        value: m ? `${formatLatencyMs((_b = m.ttft) == null ? void 0 : _b.p50_ms)} / ${formatLatencyMs((_c = m.ttft) == null ? void 0 : _c.p95_ms)}` : "—",
        sub: ((_d = m == null ? void 0 : m.ttft) == null ? void 0 : _d.avg_ms) !== null && ((_e = m == null ? void 0 : m.ttft) == null ? void 0 : _e.avg_ms) !== void 0 ? `Média: ${formatLatencyMs(m.ttft.avg_ms)}` : "Primeiro token",
        tone: healthToTone(hlt == null ? void 0 : hlt.ttft)
      },
      {
        label: "Duração p50 / p95",
        value: m ? `${formatLatencyMs((_f = m.duration) == null ? void 0 : _f.p50_ms)} / ${formatLatencyMs((_g = m.duration) == null ? void 0 : _g.p95_ms)}` : "—",
        sub: ((_h = m == null ? void 0 : m.duration) == null ? void 0 : _h.avg_ms) !== null && ((_i = m == null ? void 0 : m.duration) == null ? void 0 : _i.avg_ms) !== void 0 ? `Média: ${formatLatencyMs(m.duration.avg_ms)}` : "Resposta completa"
      },
      {
        label: "Saúde geral",
        value: typeof (hlt == null ? void 0 : hlt.score) === "number" ? `${Math.round(hlt.score)}/100` : healthLabelPt(hlt == null ? void 0 : hlt.overall),
        sub: (snap == null ? void 0 : snap.coverage) && typeof snap.coverage.aggregation_lag_seconds === "number" ? `Atraso de agregação: ${snap.coverage.aggregation_lag_seconds}s` : "Monitor de canais",
        tone: healthToTone(hlt == null ? void 0 : hlt.overall)
      }
    ];
    return h(
      "div",
      {
        "data-quality-kpi-strip": "true",
        style: {
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: "12px"
        }
      },
      tiles.map(
        (t) => h(
          "div",
          {
            key: t.label,
            className: "ui-card",
            style: {
              ...BASE_CARD_STYLE,
              borderLeft: t.tone && t.tone !== "neutral" ? `3px solid ${toneColor(t.tone)}` : "1px solid var(--border-primary)",
              display: "flex",
              flexDirection: "column",
              gap: "4px"
            }
          },
          h(
            "span",
            {
              style: {
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "11.5px",
                fontWeight: 500,
                color: "var(--text-secondary)"
              }
            },
            t.tone && t.tone !== "neutral" ? h("span", {
              style: {
                width: "6px",
                height: "6px",
                borderRadius: "50%",
                backgroundColor: toneColor(t.tone),
                flexShrink: 0
              }
            }) : null,
            t.label
          ),
          h(
            "div",
            {
              style: {
                fontSize: "17px",
                fontWeight: 700,
                color: "var(--text-primary)",
                ...TABULAR_STYLE
              }
            },
            t.value
          ),
          h(
            "span",
            {
              style: {
                fontSize: "11px",
                color: "var(--text-secondary)",
                ...TABULAR_STYLE
              }
            },
            t.sub
          )
        )
      )
    );
  }
  function QualityModelsTable(props) {
    return h(
      "div",
      {
        "data-quality-models-table": "true",
        className: "ui-card",
        style: {
          ...BASE_CARD_STYLE,
          display: "flex",
          flexDirection: "column",
          gap: "10px"
        }
      },
      h(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "8px"
          }
        },
        h(
          "span",
          { style: { fontSize: "13px", fontWeight: 600, color: "var(--text-primary)" } },
          `Modelos (${props.rows.length})`
        ),
        h(
          "span",
          { style: { fontSize: "11px", color: "var(--text-secondary)" } },
          "Disponibilidade e latência do gateway com benchmark local de tool-calling"
        )
      ),
      props.rows.length === 0 ? h(
        "div",
        {
          "data-quality-empty-state": "true",
          style: {
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "10px",
            padding: "24px 16px",
            borderRadius: "12px",
            backgroundColor: "var(--surface-inset)",
            border: "1px dashed var(--border-primary)",
            textAlign: "center"
          }
        },
        h(
          "span",
          { style: { fontSize: "13px", fontWeight: 500, color: "var(--text-primary)" } },
          "Nenhuma medição ainda. Medir agora leva ~1 min."
        ),
        h(
          "button",
          {
            type: "button",
            "data-quality-empty-measure": "true",
            disabled: props.measuring,
            onClick: props.onMeasureNow,
            style: {
              fontFamily: "inherit",
              fontSize: "12px",
              fontWeight: 600,
              padding: "6px 14px",
              borderRadius: "8px",
              border: "1px solid var(--affordance-accent-prominent, var(--border-primary))",
              backgroundColor: "var(--affordance-accent-prominent, var(--affordance-selected))",
              color: "var(--text-on-accent, var(--text-primary))",
              cursor: props.measuring ? "not-allowed" : "pointer"
            }
          },
          props.measuring ? props.measureProgress || "Medindo..." : "Medir agora"
        )
      ) : h(
        "div",
        { style: { overflowX: "auto" } },
        h(
          "table",
          {
            style: {
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "12px",
              ...TABULAR_STYLE
            }
          },
          h(
            "thead",
            null,
            h(
              "tr",
              {
                style: {
                  textAlign: "left",
                  color: "var(--text-secondary)",
                  borderBottom: "1px solid var(--border-primary)"
                }
              },
              [
                "Modelo",
                "Canal",
                "Score",
                "Disponibilidade",
                "TTFT p50 / p95",
                "Duração p50 / p95",
                "Erros",
                "Tool-calling"
              ].map(
                (col) => h(
                  "th",
                  {
                    key: col,
                    style: {
                      padding: "7px 8px",
                      fontWeight: 600,
                      fontSize: "11px",
                      whiteSpace: "nowrap"
                    }
                  },
                  col
                )
              )
            )
          ),
          h(
            "tbody",
            null,
            props.rows.map((row) => {
              const tone = healthToTone(row.healthBand);
              const bench = row.bench;
              const benchTone = !bench ? "neutral" : bench.toolCallOk && bench.online ? "ok" : bench.online ? "warn" : "error";
              const benchLabel = !bench ? "Sem bench" : bench.toolCallOk ? `OK (${bench.qualityScore}/100)` : `Falha (${bench.qualityScore}/100)`;
              const barScore = typeof (bench == null ? void 0 : bench.qualityScore) === "number" ? Math.max(0, Math.min(100, Math.round(bench.qualityScore))) : typeof row.healthScore === "number" ? Math.max(0, Math.min(100, Math.round(row.healthScore))) : typeof row.availabilityPct === "number" ? Math.max(0, Math.min(100, Math.round(row.availabilityPct))) : null;
              const barTone = barScore === null ? "neutral" : barScore >= 80 ? "ok" : barScore >= 50 ? "warn" : "error";
              return h(
                "tr",
                {
                  key: row.key,
                  style: {
                    borderBottom: "1px solid var(--border-primary)"
                  }
                },
                h(
                  "td",
                  {
                    style: {
                      padding: "8px",
                      fontWeight: 500,
                      color: "var(--text-primary)",
                      whiteSpace: "nowrap"
                    }
                  },
                  row.model
                ),
                h(
                  "td",
                  {
                    style: {
                      padding: "8px",
                      color: "var(--text-secondary)",
                      whiteSpace: "nowrap"
                    }
                  },
                  row.platform || "—"
                ),
                h(
                  "td",
                  { style: { padding: "8px", whiteSpace: "nowrap", minWidth: "116px" } },
                  h(
                    "div",
                    { style: { display: "flex", alignItems: "center", gap: "8px" } },
                    h(
                      "div",
                      {
                        "data-quality-score-bar": "true",
                        style: {
                          width: "64px",
                          height: "5px",
                          borderRadius: "999px",
                          backgroundColor: "var(--surface-inset)",
                          overflow: "hidden",
                          flexShrink: 0
                        }
                      },
                      barScore !== null && h("div", {
                        style: {
                          width: `${Math.max(4, barScore)}%`,
                          height: "100%",
                          borderRadius: "999px",
                          backgroundColor: toneColor(barTone)
                        }
                      })
                    ),
                    h(
                      "span",
                      { style: { fontSize: "11.5px", fontWeight: 600, color: "var(--text-primary)" } },
                      barScore !== null ? `${barScore}` : "—"
                    )
                  )
                ),
                h(
                  "td",
                  { style: { padding: "8px", whiteSpace: "nowrap" } },
                  h(
                    "div",
                    { style: { display: "inline-flex", alignItems: "center", gap: "6px" } },
                    h(
                      "span",
                      { style: { fontWeight: 600, color: "var(--text-primary)" } },
                      row.availabilityPct !== null ? `${row.availabilityPct.toFixed(1)}%` : "—"
                    ),
                    row.hasGatewayData && h(SemanticBadge, {
                      tone,
                      label: row.healthScore !== null ? `${Math.round(row.healthScore)}` : healthLabelPt(row.healthBand)
                    })
                  )
                ),
                h(
                  "td",
                  { style: { padding: "8px", color: "var(--text-primary)", whiteSpace: "nowrap" } },
                  `${formatLatencyMs(row.ttftP50Ms)} / ${formatLatencyMs(row.ttftP95Ms)}`
                ),
                h(
                  "td",
                  { style: { padding: "8px", color: "var(--text-secondary)", whiteSpace: "nowrap" } },
                  `${formatLatencyMs(row.durationP50Ms)} / ${formatLatencyMs(row.durationP95Ms)}`
                ),
                h(
                  "td",
                  {
                    style: {
                      padding: "8px",
                      color: row.errorRatePct !== null && row.errorRatePct >= 5 ? SEMANTIC_COLORS.error : row.errorRatePct !== null && row.errorRatePct > 0 ? SEMANTIC_COLORS.warn : "var(--text-secondary)",
                      whiteSpace: "nowrap"
                    }
                  },
                  row.errorRatePct !== null ? `${row.errorRatePct.toFixed(2)}%` : "—"
                ),
                h(
                  "td",
                  { style: { padding: "8px", whiteSpace: "nowrap" } },
                  h(SemanticBadge, {
                    tone: benchTone,
                    label: benchLabel,
                    title: bench ? `${bench.errorMsg || "Tool-calling verificado"} (${formatRelativeAge$1(bench.testedAt)})` : "Execute o benchmark local na aba Ranking ou Autopiloto"
                  })
                )
              );
            })
          )
        )
      )
    );
  }
  function QualityMatrixGrid(props) {
    var _a;
    const grid = buildChannelModelMatrixGrid((_a = props.matrixState) == null ? void 0 : _a.data);
    return h(
      "div",
      {
        "data-quality-matrix": "true",
        className: "ui-card",
        style: {
          ...BASE_CARD_STYLE,
          display: "flex",
          flexDirection: "column",
          gap: "10px"
        }
      },
      h(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "8px"
          }
        },
        h(
          "span",
          { style: { fontSize: "13px", fontWeight: 600, color: "var(--text-primary)" } },
          "Matriz Canal × Modelo"
        ),
        h(
          "div",
          { style: { display: "inline-flex", gap: "4px" } },
          [
            { id: "platform_model", label: "Plataforma × Modelo" },
            { id: "platform_group_model", label: "Canal/Grupo × Modelo" }
          ].map((opt) => {
            const active = props.groupBy === opt.id;
            return h(
              "button",
              {
                key: opt.id,
                type: "button",
                onClick: () => props.onChangeGroupBy(opt.id),
                style: {
                  fontFamily: "inherit",
                  fontSize: "11px",
                  fontWeight: active ? 600 : 500,
                  padding: "4px 8px",
                  borderRadius: "6px",
                  border: "1px solid var(--border-primary)",
                  backgroundColor: active ? "var(--affordance-selected)" : "transparent",
                  color: active ? "var(--text-primary)" : "var(--text-secondary)",
                  cursor: "pointer"
                }
              },
              opt.label
            );
          })
        )
      ),
      grid.channels.length === 0 || grid.models.length === 0 ? h(
        "div",
        { style: { fontSize: "12px", color: "var(--text-secondary)", padding: "10px 0" } },
        "Sem combinações canal × modelo registradas neste período."
      ) : h(
        "div",
        { style: { overflowX: "auto" } },
        h(
          "table",
          {
            style: {
              width: "100%",
              borderCollapse: "separate",
              borderSpacing: "4px",
              fontSize: "11.5px",
              ...TABULAR_STYLE
            }
          },
          h(
            "thead",
            null,
            h(
              "tr",
              null,
              h(
                "th",
                {
                  style: {
                    textAlign: "left",
                    padding: "6px 8px",
                    color: "var(--text-secondary)",
                    fontWeight: 600
                  }
                },
                "Canal"
              ),
              grid.models.map(
                (mod) => h(
                  "th",
                  {
                    key: mod,
                    style: {
                      textAlign: "center",
                      padding: "6px 8px",
                      color: "var(--text-secondary)",
                      fontWeight: 600,
                      whiteSpace: "nowrap"
                    }
                  },
                  mod
                )
              )
            )
          ),
          h(
            "tbody",
            null,
            grid.channels.map(
              (ch) => h(
                "tr",
                { key: ch },
                h(
                  "td",
                  {
                    style: {
                      padding: "6px 8px",
                      fontWeight: 600,
                      color: "var(--text-primary)",
                      whiteSpace: "nowrap"
                    }
                  },
                  ch
                ),
                grid.models.map((mod) => {
                  var _a2, _b, _c, _d, _e, _f, _g, _h;
                  const cell = (_a2 = grid.cells[ch]) == null ? void 0 : _a2[mod];
                  if (!cell) {
                    return h(
                      "td",
                      {
                        key: `${ch}::${mod}`,
                        style: {
                          textAlign: "center",
                          padding: "6px 8px",
                          borderRadius: "8px",
                          backgroundColor: "var(--surface-inset)",
                          color: "var(--text-secondary)"
                        }
                      },
                      "—"
                    );
                  }
                  const tone = healthToTone((_b = cell.health) == null ? void 0 : _b.overall);
                  const borderCol = tone === "neutral" ? "var(--border-primary)" : toneColor(tone);
                  return h(
                    "td",
                    {
                      key: `${ch}::${mod}`,
                      title: `${ch} / ${mod} — Saúde: ${healthLabelPt((_c = cell.health) == null ? void 0 : _c.overall)}`,
                      style: {
                        textAlign: "center",
                        padding: "6px 8px",
                        borderRadius: "8px",
                        backgroundColor: "var(--surface-inset)",
                        border: `1px solid ${borderCol}`,
                        whiteSpace: "nowrap"
                      }
                    },
                    h(
                      "div",
                      { style: { fontWeight: 600, color: "var(--text-primary)" } },
                      formatAvailabilityPct((_d = cell.metrics) == null ? void 0 : _d.success_rate)
                    ),
                    h(
                      "div",
                      { style: { fontSize: "10.5px", color: "var(--text-secondary)" } },
                      `p50 ${formatLatencyMs(((_f = (_e = cell.metrics) == null ? void 0 : _e.ttft) == null ? void 0 : _f.p50_ms) ?? ((_h = (_g = cell.metrics) == null ? void 0 : _g.duration) == null ? void 0 : _h.p50_ms))}`
                    )
                  );
                })
              )
            )
          )
        )
      )
    );
  }
  function QualityErrorsList(props) {
    var _a, _b;
    const items = ((_b = (_a = props.errorsState) == null ? void 0 : _a.data) == null ? void 0 : _b.items) || [];
    return h(
      "div",
      {
        "data-quality-errors": "true",
        className: "ui-card",
        style: {
          ...BASE_CARD_STYLE,
          display: "flex",
          flexDirection: "column",
          gap: "8px"
        }
      },
      h(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "6px"
          }
        },
        h(
          "span",
          { style: { fontSize: "13px", fontWeight: 600, color: "var(--text-primary)" } },
          `Erros recentes (${items.length})`
        ),
        h(
          "span",
          { style: { fontSize: "11px", color: "var(--text-secondary)" } },
          "Taxonomia do monitor de canais"
        )
      ),
      items.length === 0 ? h(
        "div",
        { style: { fontSize: "12px", color: "var(--text-secondary)", padding: "8px 0" } },
        "Nenhum erro registrado no período."
      ) : h(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "6px" } },
        items.map(
          (errRow) => h(
            "div",
            {
              key: errRow.category,
              style: {
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "8px",
                padding: "7px 10px",
                borderRadius: "8px",
                backgroundColor: "var(--surface-inset)",
                border: "1px solid var(--border-primary)",
                opacity: errRow.ignored ? 0.65 : 1,
                ...TABULAR_STYLE
              }
            },
            h(
              "div",
              { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
              h(
                "span",
                { style: { fontSize: "12px", fontWeight: 600, color: "var(--text-primary)" } },
                errRow.category
              ),
              errRow.ignored && h(SemanticBadge, { tone: "neutral", label: "Ignorado no score" }),
              errRow.details && errRow.details.length > 0 && h(
                "span",
                { style: { fontSize: "11px", color: "var(--text-secondary)" } },
                errRow.details.slice(0, 2).map(
                  (d) => [d.platform, d.model, d.status_code ? `HTTP ${d.status_code}` : null].filter(Boolean).join(" — ")
                ).filter(Boolean).join(", ")
              )
            ),
            h(
              "div",
              { style: { display: "flex", alignItems: "center", gap: "8px" } },
              errRow.count > 0 && h(
                "span",
                { style: { fontSize: "11px", color: "var(--text-secondary)" } },
                `${errRow.count}×`
              ),
              h(
                "span",
                {
                  style: {
                    fontSize: "12px",
                    fontWeight: 600,
                    color: errRow.ignored ? "var(--text-secondary)" : SEMANTIC_COLORS.error
                  }
                },
                formatErrorRatePct(errRow.rate)
              )
            )
          )
        )
      )
    );
  }
  return function QualityTab(props) {
    const [range, setRange] = React.useState("24h");
    const [platform, setPlatform] = React.useState("all");
    const [groupBy, setGroupBy] = React.useState("platform_model");
    const [loading, setLoading] = React.useState(false);
    const [measuring, setMeasuring] = React.useState(false);
    const [measureProgress, setMeasureProgress] = React.useState(null);
    const [bundle, setBundle] = React.useState(
      () => props.initialBundle ?? null
    );
    const refresh = React.useCallback(async () => {
      if (props.initialBundle && !props.token && !props.loadToken) return;
      setLoading(true);
      try {
        let tok = String(props.token || "").trim();
        if (!tok && typeof props.loadToken === "function") {
          tok = String(await props.loadToken() || "").trim();
        }
        const filter = {
          range,
          ...platform !== "all" ? { platforms: [platform] } : {}
        };
        const res = await fetchChannelMonitorBundle(ctx, tok, filter, groupBy);
        setBundle(res);
      } finally {
        setLoading(false);
      }
    }, [range, platform, groupBy, props.token]);
    const handleMeasureNow = React.useCallback(async () => {
      if (measuring) return;
      setMeasuring(true);
      setMeasureProgress("Medindo...");
      try {
        if (typeof props.onMeasureNow === "function") {
          await props.onMeasureNow((msg) => setMeasureProgress(msg));
        }
        await refresh();
      } finally {
        setMeasuring(false);
        setMeasureProgress(null);
      }
    }, [measuring, props.onMeasureNow, refresh]);
    React.useEffect(() => {
      if (props.initialBundle) return;
      void refresh();
    }, [refresh, props.initialBundle]);
    const platforms = React.useMemo(() => {
      var _a, _b, _c, _d;
      const fromDims = ((_b = (_a = bundle == null ? void 0 : bundle.dimensions) == null ? void 0 : _a.data) == null ? void 0 : _b.platforms) || [];
      if (fromDims.length > 0) {
        return fromDims.map((p) => ({ value: p.value, label: p.label || p.value }));
      }
      const fromModels = Array.from(
        new Set((((_d = (_c = bundle == null ? void 0 : bundle.models) == null ? void 0 : _c.data) == null ? void 0 : _d.items) || []).map((m) => m.platform).filter(Boolean))
      );
      return fromModels.map((p) => ({ value: p, label: p }));
    }, [bundle]);
    const mergedRows = React.useMemo(
      () => {
        var _a, _b;
        return mergeModelsWithQualityBench((_b = (_a = bundle == null ? void 0 : bundle.models) == null ? void 0 : _a.data) == null ? void 0 : _b.items, props.qualityBench);
      },
      [bundle, props.qualityBench]
    );
    const aggStatus = React.useMemo(() => resolveAggregateStatus(bundle), [bundle]);
    const summaryStats = React.useMemo(() => {
      let approved = 0;
      let rejected = 0;
      let latestMs = 0;
      let latestIso = aggStatus.fetched_at || null;
      if (latestIso) {
        const t = Date.parse(latestIso);
        if (Number.isFinite(t)) latestMs = t;
      }
      for (const row of mergedRows) {
        const b = row.bench;
        if (b == null ? void 0 : b.testedAt) {
          const t = Date.parse(b.testedAt);
          if (Number.isFinite(t) && t > latestMs) {
            latestMs = t;
            latestIso = b.testedAt;
          }
        }
        if (b) {
          if (b.online && b.toolCallOk) approved += 1;
          else rejected += 1;
        } else {
          const tone = healthToTone(row.healthBand);
          if (tone === "ok") approved += 1;
          else if (tone === "error") rejected += 1;
        }
      }
      return {
        measuredCount: mergedRows.length,
        approvedCount: approved,
        rejectedCount: rejected,
        lastMeasuredIso: latestIso
      };
    }, [mergedRows, aggStatus.fetched_at]);
    return h(
      "div",
      {
        "data-quality-tab": "true",
        style: {
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          fontFamily: "inherit"
        }
      },
      h(QualityStatusBar, {
        range,
        onChangeRange: setRange,
        platform,
        platforms,
        onChangePlatform: setPlatform,
        loading,
        measuring,
        measureProgress,
        onMeasureNow: () => void handleMeasureNow(),
        onRefresh: () => void refresh(),
        aggStatus,
        measuredCount: summaryStats.measuredCount,
        approvedCount: summaryStats.approvedCount,
        rejectedCount: summaryStats.rejectedCount,
        lastMeasuredIso: summaryStats.lastMeasuredIso
      }),
      h(QualityKpiStrip, { snapshot: (bundle == null ? void 0 : bundle.snapshot) ?? null }),
      h(QualityModelsTable, {
        rows: mergedRows,
        modelsState: (bundle == null ? void 0 : bundle.models) ?? null,
        measuring,
        measureProgress,
        onMeasureNow: () => void handleMeasureNow()
      }),
      h(QualityMatrixGrid, {
        matrixState: (bundle == null ? void 0 : bundle.matrix) ?? null,
        groupBy,
        onChangeGroupBy: setGroupBy
      }),
      h(QualityErrorsList, { errorsState: (bundle == null ? void 0 : bundle.errors) ?? null })
    );
  };
}
const ROUTING_SUBSECTIONS = [
  {
    id: "ranking",
    label: "Ranking",
    title: "Ranking de modelos",
    description: "Compara disponibilidade, latência, custo e qualidade dos modelos disponíveis para escolha automática."
  },
  {
    id: "router",
    label: "Roteador Local",
    title: "Roteador Local",
    description: "Gerencia os tiers locais, cobertura das APIs, circuit breakers e registros recentes de failover."
  },
  {
    id: "autopilot",
    label: "Autopiloto & VIP",
    title: "Autopiloto & VIP",
    description: "Controla a troca automática em caso de falha, proteção prioritária dos agentes VIP e quarentenas ativas."
  }
];
function renderRoutingSubnav(React, props) {
  var _a;
  const h = React.createElement;
  const HostTabs = (_a = props.hostUI) == null ? void 0 : _a.Tabs;
  const rawQ = Number(props.quarantinesCount);
  const qCount = Number.isFinite(rawQ) && rawQ > 0 ? Math.trunc(rawQ) : 0;
  const items = ROUTING_SUBSECTIONS.map((sub) => ({
    value: sub.id,
    label: sub.id === "autopilot" && qCount > 0 ? `${sub.label} (${qCount})` : sub.label
  }));
  const subnavStyle = {
    display: "flex",
    alignItems: "center",
    flexWrap: "nowrap",
    overflowX: "auto",
    maxWidth: "100%"
  };
  if (typeof HostTabs === "function") {
    return h(
      "div",
      {
        className: "nm-routing-subnav",
        "data-testid": "routing-subnav",
        "data-host-ui-segmented": "true",
        style: subnavStyle
      },
      h(HostTabs, {
        value: props.active,
        items,
        label: "Subseções de Roteamento",
        onValueChange: props.onChange,
        variant: "segmented"
      })
    );
  }
  return h(
    "div",
    {
      className: "nm-routing-subnav",
      "data-testid": "routing-subnav",
      "data-host-ui-segmented": "false",
      style: subnavStyle
    },
    h(
      "div",
      {
        className: "nm-segmented",
        role: "tablist",
        "aria-label": "Subseções de Roteamento",
        style: {
          display: "inline-flex",
          flexWrap: "nowrap",
          whiteSpace: "nowrap",
          flexShrink: 0
        }
      },
      items.map((item) => {
        const active = props.active === item.value;
        return h(
          "button",
          {
            key: item.value,
            type: "button",
            role: "tab",
            className: "nm-seg-btn",
            "aria-selected": active ? "true" : "false",
            "data-active": active ? "true" : "false",
            onClick: () => props.onChange(item.value),
            style: { whiteSpace: "nowrap", flexShrink: 0 }
          },
          item.label
        );
      })
    )
  );
}
function createRoutingTabComponent(ctx) {
  const React = ctx.react;
  const h = React.createElement;
  return function RoutingTab(props) {
    const [sub, setSub] = React.useState(props.initialSubsection ?? "ranking");
    const activeDef = ROUTING_SUBSECTIONS.find((item) => item.id === sub) ?? ROUTING_SUBSECTIONS[0];
    const body = sub === "router" ? props.routerElement : sub === "autopilot" ? props.autopilotElement : props.rankingElement;
    return h(
      "section",
      {
        className: "nm-routing-tab",
        "data-testid": "routing-tab",
        "data-active-subsection": sub,
        style: { display: "flex", flexDirection: "column", gap: "14px" }
      },
      renderRoutingSubnav(React, {
        active: sub,
        onChange: setSub,
        quarantinesCount: props.quarantinesCount,
        hostUI: props.hostUI
      }),
      h(
        "header",
        {
          className: "nm-routing-sub-header",
          "data-testid": "routing-subsection-header",
          style: { display: "flex", flexDirection: "column", gap: "2px" }
        },
        h(
          "h3",
          {
            "data-testid": "routing-subsection-title",
            style: {
              margin: 0,
              fontSize: "15px",
              fontWeight: 600,
              lineHeight: "20px",
              color: "var(--text-primary, var(--nm-fg))"
            }
          },
          activeDef.title
        ),
        h(
          "p",
          {
            "data-testid": "routing-subsection-description",
            style: {
              margin: 0,
              fontSize: "12.5px",
              lineHeight: "18px",
              color: "var(--text-secondary, var(--nm-muted))"
            }
          },
          activeDef.description
        )
      ),
      body
    );
  };
}
const HOST_UI_AUDIT = Object.freeze({
  packageVersion: "0.0.0-preview.1-89e2d15",
  contextUiServiceDeclared: false,
  existsInBuzzAuthorDesignSystem: [
    "AlertDialog",
    "Avatar",
    "AvatarStack",
    "Button",
    "Checkbox",
    "Dialog",
    "EmptyState",
    "Field",
    "Header",
    "IconButton",
    "InlineChip",
    "Input",
    "Menu",
    "ModalWindowDrag",
    "NavigationItem",
    "PanelHeader",
    "PanelHeaderLabel",
    "Popover",
    "PreferenceRow",
    "PreviewCard",
    "RadioGroup",
    "ScrollEdgeMaterial",
    "Select",
    "ShimmerText",
    "TabDragFeedback",
    "Tabs",
    "Textarea",
    "Toast",
    "Tooltip",
    "TypingDots",
    "ThinkingBadge"
  ],
  missingFromBuzzAuthorTypes: [
    "ctx.ui (Cordis Context service)",
    "Accordion",
    "SearchField",
    "Switch",
    "SwitchPreferenceRow",
    "SplitButton",
    "Badge",
    "CountBadge",
    "ValueChip",
    "KeyboardShortcut",
    "SettingsGroup",
    "SettingsGroupExpand",
    "LoadingRegion",
    "MessageListRow",
    "IdentityRow",
    "RelativeTime (React component; only relativeTimestamp helper exists)"
  ]
});
function resolveHostUI(ctx) {
  var _a;
  if (!ctx || typeof ctx !== "object") return null;
  try {
    const reflected = typeof ((_a = ctx.reflect) == null ? void 0 : _a.get) === "function" ? ctx.reflect.get("ui") : null;
    if (reflected && typeof reflected === "object") {
      return reflected;
    }
  } catch {
  }
  if (ctx.ui && typeof ctx.ui === "object") {
    return ctx.ui;
  }
  return null;
}
function getAvailableHostUINames(hostUI) {
  if (!hostUI) return [];
  return Object.keys(hostUI).filter((k) => typeof hostUI[k] === "function");
}
const STATE_LABELS = {
  live: "ao vivo",
  stale: "desatualizado",
  error: "erro"
};
function toEpochMs(value) {
  if (value === null || value === void 0) return null;
  if (value instanceof Date) {
    const t = value.getTime();
    return Number.isFinite(t) ? t : null;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return null;
    return value < 1e12 ? value * 1e3 : value;
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}
function formatRelativeAge(updatedAt, nowMs = Date.now()) {
  const ts = toEpochMs(updatedAt);
  if (ts === null) return "sem leitura";
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1e3));
  if (diffSec < 5) return "agora";
  if (diffSec < 60) return `há ${diffSec}s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `há ${diffMin}m`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `há ${diffHour}h`;
  const diffDay = Math.floor(diffHour / 24);
  return `há ${diffDay}d`;
}
function renderDataAge(React, props) {
  var _a;
  const h = React.createElement;
  const state = props.state ?? "live";
  const tsMs = toEpochMs(props.updatedAt);
  const HostRelativeTime = (_a = props.hostUI) == null ? void 0 : _a.RelativeTime;
  let ageNode;
  if (typeof HostRelativeTime === "function" && tsMs !== null) {
    ageNode = h(HostRelativeTime, { timestamp: tsMs });
  } else {
    ageNode = props.label ?? formatRelativeAge(props.updatedAt, props.nowMs);
  }
  return h(
    "span",
    {
      className: "nm-data-age",
      "data-state": state,
      "data-source": props.source,
      title: `${props.source} · ${STATE_LABELS[state]}`
    },
    h("span", { className: "nm-data-age-dot", "aria-hidden": "true" }),
    h("span", { className: "nm-data-age-state" }, STATE_LABELS[state]),
    h("span", { "aria-hidden": "true" }, "·"),
    h("span", null, props.source),
    h("span", { "aria-hidden": "true" }, "·"),
    h("span", { className: "nm-num" }, ageNode)
  );
}
let trendAreaGradSeq = 0;
function nextTrendGradientId(reactId) {
  trendAreaGradSeq += 1;
  const clean = String(reactId || "").replace(/[^a-zA-Z0-9_-]/g, "");
  return clean ? `nm-trend-grad-${clean}-${trendAreaGradSeq}` : `nm-trend-grad-${trendAreaGradSeq}`;
}
function resolveToneAccent(tone) {
  if (tone === "ok") return "var(--nm-ok)";
  if (tone === "warn") return "var(--nm-warn)";
  if (tone === "danger") return "var(--nm-danger)";
  if (tone === "info") return "var(--nm-info)";
  return "var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))";
}
function createTrendAreaChartComponent(React) {
  const h = React.createElement;
  return function TrendAreaChart(props) {
    var _a, _b;
    const rawReactId = typeof React.useId === "function" ? React.useId() : "";
    const gradientId = typeof React.useMemo === "function" ? React.useMemo(() => nextTrendGradientId(rawReactId), []) : nextTrendGradientId(rawReactId);
    const [hoveredIdx, setHoveredIdx] = React.useState(null);
    const clean = (props.points || []).filter(
      (p) => p && typeof p.value === "number" && Number.isFinite(p.value)
    );
    if (clean.length === 0) {
      return h(
        "div",
        {
          className: "ov-chart-empty",
          ...props.wrapperAttr || {}
        },
        props.emptyLabel || "Sem série temporal disponível para o período."
      );
    }
    const width = Math.max(160, props.width ?? 680);
    const height = Math.max(80, props.height ?? 160);
    const padLeft = 6;
    const padRight = 6;
    const padTop = 18;
    const padBottom = 18;
    const innerW = width - padLeft - padRight;
    const innerH = height - padTop - padBottom;
    const accent = props.accentColor || resolveToneAccent(props.tone);
    const panelBg = props.panelBgColor || "var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))";
    const gridColor = props.gridColor || "var(--ov-border, var(--nm-border, var(--border-primary)))";
    const mutedColor = props.mutedColor || "var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))";
    const borderStrong = props.borderStrongColor || "var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))";
    const surfaceInset = props.surfaceInsetColor || "var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))";
    const values = clean.map((p) => p.value);
    const avgVal = typeof props.avgValue === "number" && Number.isFinite(props.avgValue) && props.avgValue > 0 ? props.avgValue : null;
    const maxVal = Math.max(...values, avgVal ?? 0, 0.01);
    const coords = clean.map((pt, idx) => {
      const x = clean.length === 1 ? padLeft + innerW / 2 : padLeft + idx / (clean.length - 1) * innerW;
      const y = padTop + innerH - pt.value / maxVal * innerH;
      return { x, y, pt };
    });
    const lastPt = coords[coords.length - 1];
    const hasPartialTail = Boolean((lastPt == null ? void 0 : lastPt.pt.isPartialToday) && coords.length >= 2);
    const solidCoords = hasPartialTail ? coords.slice(0, -1) : coords;
    const tailFrom = hasPartialTail ? coords[coords.length - 2] : null;
    const tailTo = hasPartialTail ? lastPt : null;
    const solidLinePath = solidCoords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
    const areaCoords = solidCoords.length > 0 ? solidCoords : coords;
    const baseY = (padTop + innerH).toFixed(1);
    const areaPath = areaCoords.length >= 2 ? `${areaCoords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ")} L${areaCoords[areaCoords.length - 1].x.toFixed(1)},${baseY} L${areaCoords[0].x.toFixed(1)},${baseY} Z` : "";
    const avgY = avgVal !== null ? padTop + innerH - avgVal / maxVal * innerH : null;
    const activeCoord = hoveredIdx !== null && coords[hoveredIdx] ? coords[hoveredIdx] : null;
    const firstLabel = ((_a = clean[0]) == null ? void 0 : _a.label) || "";
    const midLabel = clean.length >= 3 ? ((_b = clean[Math.floor(clean.length / 2)]) == null ? void 0 : _b.label) || "" : "";
    const lastLabel = (lastPt == null ? void 0 : lastPt.pt.isPartialToday) ? "hoje, parcial" : (lastPt == null ? void 0 : lastPt.pt.label) || "";
    const hitW = clean.length > 1 ? innerW / (clean.length - 1) : innerW;
    return h(
      "div",
      {
        className: "ov-chart-wrap",
        style: { position: "relative", width: "100%", minWidth: 0 },
        onMouseLeave: () => setHoveredIdx(null),
        ...props.wrapperAttr || {}
      },
      activeCoord && h(
        "div",
        {
          className: "ov-chart-tooltip",
          "data-chart-tooltip": "true",
          style: {
            position: "absolute",
            top: "6px",
            right: "8px",
            background: surfaceInset,
            border: `1px solid ${borderStrong}`,
            borderRadius: "10px",
            padding: "6px 10px",
            fontSize: "12px",
            pointerEvents: "none",
            zIndex: 2,
            fontVariantNumeric: "tabular-nums"
          }
        },
        h(
          "div",
          { style: { fontWeight: 600 } },
          activeCoord.pt.tooltipTitle || (activeCoord.pt.isPartialToday ? `${activeCoord.pt.label} (hoje, parcial)` : activeCoord.pt.label)
        ),
        activeCoord.pt.tooltipValue && h("div", null, activeCoord.pt.tooltipValue),
        activeCoord.pt.tooltipSub && h(
          "div",
          { style: { color: mutedColor, fontSize: "11px" } },
          activeCoord.pt.tooltipSub
        )
      ),
      h(
        "svg",
        {
          className: "ov-chart-svg",
          style: { width: "100%", height: "auto", display: "block", overflow: "visible" },
          viewBox: `0 0 ${width} ${height}`,
          role: "img",
          "aria-label": props.ariaLabel || "Gráfico de tendência"
        },
        h(
          "defs",
          null,
          h(
            "linearGradient",
            { id: gradientId, x1: "0", y1: "0", x2: "0", y2: "1" },
            h("stop", {
              offset: "0%",
              style: { stopColor: accent, stopOpacity: 0.28 }
            }),
            h("stop", {
              offset: "100%",
              style: { stopColor: accent, stopOpacity: 0 }
            })
          )
        ),
        // Linha de base
        h("line", {
          x1: padLeft,
          y1: padTop + innerH,
          x2: width - padRight,
          y2: padTop + innerH,
          stroke: gridColor,
          style: { strokeWidth: 1 }
        }),
        // Área com degradê do acento
        areaPath && h("path", {
          d: areaPath,
          fill: `url(#${gradientId})`
        }),
        // Linha média tracejada opcional
        avgY !== null && h(
          "g",
          { "data-avg-line": "true" },
          h("line", {
            x1: padLeft,
            y1: avgY.toFixed(1),
            x2: width - padRight,
            y2: avgY.toFixed(1),
            stroke: mutedColor,
            style: { strokeWidth: 1, strokeDasharray: "4 4", opacity: 0.75 }
          }),
          props.avgLabel && h(
            "text",
            {
              x: (width - padRight - 6).toFixed(1),
              y: Math.max(12, avgY - 5).toFixed(1),
              textAnchor: "end",
              style: {
                textAnchor: "end",
                fontSize: "10.5px",
                fill: mutedColor
              }
            },
            props.avgLabel
          )
        ),
        // Curva sólida (2 px)
        solidLinePath && h("path", {
          d: solidLinePath,
          fill: "none",
          stroke: accent,
          style: {
            strokeWidth: 2,
            strokeLinecap: "round",
            strokeLinejoin: "round"
          }
        }),
        // Segmento tracejado para "hoje, parcial" + ponto final vazado
        tailFrom && tailTo && h(
          "g",
          { "data-partial-today-segment": "true" },
          h("line", {
            x1: tailFrom.x.toFixed(1),
            y1: tailFrom.y.toFixed(1),
            x2: tailTo.x.toFixed(1),
            y2: tailTo.y.toFixed(1),
            stroke: accent,
            style: {
              strokeWidth: 2,
              strokeDasharray: "4 4",
              strokeLinecap: "round"
            }
          }),
          h("circle", {
            cx: tailTo.x.toFixed(1),
            cy: tailTo.y.toFixed(1),
            r: "4",
            fill: panelBg,
            stroke: accent,
            style: { strokeWidth: 2 }
          })
        ),
        // Ponto final vazado quando série não tem segmento parcial tracejado
        !hasPartialTail && lastPt && h("circle", {
          cx: lastPt.x.toFixed(1),
          cy: lastPt.y.toFixed(1),
          r: "4",
          fill: panelBg,
          stroke: accent,
          style: { strokeWidth: 2 }
        }),
        // Ponto destacado no hover
        activeCoord && h(
          "g",
          null,
          h("line", {
            x1: activeCoord.x.toFixed(1),
            y1: padTop,
            x2: activeCoord.x.toFixed(1),
            y2: padTop + innerH,
            stroke: borderStrong,
            style: { strokeWidth: 1, strokeDasharray: "2 2" }
          }),
          h("circle", {
            cx: activeCoord.x.toFixed(1),
            cy: activeCoord.y.toFixed(1),
            r: "4.5",
            fill: accent,
            stroke: panelBg,
            style: { strokeWidth: 2 }
          })
        ),
        // Colunas interativas de hover/focus por ponto
        coords.map(
          (c, idx) => h("rect", {
            key: c.pt.id || `${c.pt.label}-${idx}`,
            x: Math.max(0, c.x - hitW / 2).toFixed(1),
            y: 0,
            width: Math.max(10, hitW).toFixed(1),
            height,
            fill: "transparent",
            style: { cursor: "crosshair" },
            onMouseEnter: () => setHoveredIdx(idx),
            onFocus: () => setHoveredIdx(idx),
            tabIndex: 0,
            "aria-label": c.pt.tooltipValue ? `${c.pt.tooltipTitle || c.pt.label}: ${c.pt.tooltipValue}` : c.pt.label
          })
        )
      ),
      h(
        "div",
        {
          className: "ov-chart-axis",
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "11px",
            color: mutedColor,
            marginTop: "4px",
            fontVariantNumeric: "tabular-nums"
          }
        },
        h("span", null, firstLabel),
        midLabel ? h("span", null, midLabel) : null,
        h(
          "span",
          {
            style: (lastPt == null ? void 0 : lastPt.pt.isPartialToday) ? { color: "var(--ov-fg-sec, var(--nm-fg, inherit))", fontWeight: 500 } : void 0
          },
          lastLabel
        )
      )
    );
  };
}
function resolveGatewayOrigin() {
  try {
    const u = new URL(NEXUSMIND_API_BASE_URL);
    const host = u.hostname.startsWith("api.") ? u.hostname : `api.${u.hostname}`;
    return `${u.protocol}//${host}`;
  } catch {
    return `${"https:"}//${"api.nexusmind.digital"}`;
  }
}
const GATEWAY_ANTHROPIC_BASE_URL = resolveGatewayOrigin();
const GATEWAY_OPENAI_BASE_URL = `${GATEWAY_ANTHROPIC_BASE_URL}/v1`;
const GATEWAY_GEMINI_NATIVE_BASE_URL = `${GATEWAY_ANTHROPIC_BASE_URL}/v1beta`;
function envVarFor(prefix) {
  return `${prefix}_API_KEY`;
}
const PLATFORM_PRESENTATION_MAP = Object.freeze({
  openai: {
    platformKey: "openai",
    label: "OpenAI",
    logoKey: "openai",
    accentToken: "var(--accent-9)",
    accentSoftToken: "var(--accent-3)",
    accentBorderToken: "var(--accent-7)",
    engine: "openai",
    baseUrl: GATEWAY_OPENAI_BASE_URL,
    piApi: "openai-compatible",
    piBaseUrl: GATEWAY_OPENAI_BASE_URL,
    apiKeyEnv: envVarFor("OPENAI"),
    defaultModel: "gpt-6.1-terra",
    defaultCtx: 131072,
    defaultOut: 8192,
    isGeneric: false
  },
  anthropic: {
    platformKey: "anthropic",
    label: "Anthropic",
    logoKey: "claude",
    accentToken: "var(--accent-9)",
    accentSoftToken: "var(--accent-3)",
    accentBorderToken: "var(--accent-7)",
    engine: "anthropic",
    baseUrl: GATEWAY_ANTHROPIC_BASE_URL,
    piApi: "anthropic-messages",
    piBaseUrl: GATEWAY_ANTHROPIC_BASE_URL,
    apiKeyEnv: envVarFor("ANTHROPIC"),
    defaultModel: "claude-sonnet-4-6",
    defaultCtx: 2e5,
    defaultOut: 8192,
    isGeneric: false
  },
  gemini: {
    platformKey: "gemini",
    label: "Gemini",
    logoKey: "gemini",
    accentToken: "var(--accent-9)",
    accentSoftToken: "var(--accent-3)",
    accentBorderToken: "var(--accent-7)",
    engine: "openai",
    baseUrl: GATEWAY_OPENAI_BASE_URL,
    nativeBaseUrl: GATEWAY_GEMINI_NATIVE_BASE_URL,
    piApi: "openai-compatible",
    piBaseUrl: GATEWAY_OPENAI_BASE_URL,
    apiKeyEnv: envVarFor("GEMINI"),
    defaultModel: "gemini-2.5-flash",
    defaultCtx: 1048576,
    defaultOut: 65536,
    isGeneric: false
  },
  antigravity: {
    platformKey: "antigravity",
    label: "Antigravity",
    logoKey: "gemini",
    accentToken: "var(--accent-9)",
    accentSoftToken: "var(--accent-3)",
    accentBorderToken: "var(--accent-7)",
    engine: "openai",
    baseUrl: GATEWAY_OPENAI_BASE_URL,
    piApi: "openai-compatible",
    piBaseUrl: GATEWAY_OPENAI_BASE_URL,
    apiKeyEnv: envVarFor("ANTIGRAVITY"),
    defaultModel: "gemini-2.5-flash",
    defaultCtx: 1048576,
    defaultOut: 65536,
    isGeneric: false
  },
  grok: {
    platformKey: "grok",
    label: "Grok",
    logoKey: "grok",
    accentToken: "var(--accent-9)",
    accentSoftToken: "var(--accent-3)",
    accentBorderToken: "var(--accent-7)",
    engine: "openai",
    baseUrl: GATEWAY_OPENAI_BASE_URL,
    piApi: "openai-compatible",
    piBaseUrl: GATEWAY_OPENAI_BASE_URL,
    apiKeyEnv: envVarFor("GROK"),
    defaultModel: "grok-4.5",
    defaultCtx: 131072,
    defaultOut: 8192,
    isGeneric: false
  }
});
const CANONICAL_PLATFORM_PROVIDER_IDS = Object.freeze({
  openai: "nexusmind_openai",
  anthropic: "nexusmind_anthropic",
  gemini: "nexusmind_gemini",
  antigravity: "nexusmind_antigravity",
  grok: "nexusmind_grok"
});
function normalizePlatformKey(rawPlatform, groupName) {
  const p = String(rawPlatform || "").trim().toLowerCase();
  if (p === "claude") return "anthropic";
  if (p === "xai") return "grok";
  if (p === "google" || p === "google-ai" || p === "vertex-gemini") return "gemini";
  if (p) return p;
  const n = String(groupName || "").trim().toLowerCase();
  if (n.includes("antigravity")) return "antigravity";
  if (n.includes("gemini")) return "gemini";
  if (n.includes("claude") || n.includes("anthropic")) return "anthropic";
  if (n.includes("grok") || n.includes("xai")) return "grok";
  if (n.includes("openai") || n.includes("gpt")) return "openai";
  return "custom";
}
function slugifyGroupSegment(input) {
  return String(input || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40) || "group";
}
function getPlatformPresentation(rawPlatform, groupName) {
  const key = normalizePlatformKey(rawPlatform, groupName);
  const known = PLATFORM_PRESENTATION_MAP[key];
  if (known) return known;
  const cleanLabel = key === "custom" ? String(groupName || "").trim() || "Grupo" : key.charAt(0).toUpperCase() + key.slice(1);
  const envSlug = slugifyGroupSegment(key === "custom" ? groupName || "custom" : key).toUpperCase();
  return {
    platformKey: key,
    label: cleanLabel,
    logoKey: "generic",
    accentToken: "var(--accent-9)",
    accentSoftToken: "var(--accent-3)",
    accentBorderToken: "var(--accent-7)",
    engine: "openai",
    baseUrl: GATEWAY_OPENAI_BASE_URL,
    piApi: "openai-compatible",
    piBaseUrl: GATEWAY_OPENAI_BASE_URL,
    apiKeyEnv: envVarFor(`NEXUSMIND_${envSlug}`),
    defaultModel: "",
    defaultCtx: 131072,
    defaultOut: 8192,
    isGeneric: true
  };
}
function deriveProviderIdForGroup(group, usedIds) {
  const platformKey = normalizePlatformKey(group.platform, group.name);
  const canonicalId = CANONICAL_PLATFORM_PROVIDER_IDS[platformKey];
  if (canonicalId && !usedIds.has(canonicalId)) {
    usedIds.add(canonicalId);
    return canonicalId;
  }
  const baseSlug = slugifyGroupSegment(group.name || platformKey);
  const candidate = baseSlug.startsWith("nexusmind_") ? baseSlug : `nexusmind_${baseSlug}`;
  if (!usedIds.has(candidate)) {
    usedIds.add(candidate);
    return candidate;
  }
  const withId = `${candidate}_${group.id}`;
  usedIds.add(withId);
  return withId;
}
function formatRateMultiplier(rate) {
  if (typeof rate !== "number" || !Number.isFinite(rate) || rate <= 0) return "1x";
  const rounded = Number(rate.toFixed(2));
  return `${rounded}x`;
}
function buildAccountGroupsFromApi(input) {
  const keysList = Array.isArray(input.keys) ? input.keys : [];
  const ratesMap = input.rates && typeof input.rates === "object" ? input.rates : {};
  const localKeys = input.localKeys && typeof input.localKeys === "object" ? input.localKeys : {};
  const mergedGroupById = /* @__PURE__ */ new Map();
  for (const g of Array.isArray(input.groups) ? input.groups : []) {
    if (g && typeof g.id === "number") {
      mergedGroupById.set(g.id, g);
    }
  }
  for (const k of keysList) {
    if ((k == null ? void 0 : k.group) && typeof k.group.id === "number" && !mergedGroupById.has(k.group.id)) {
      mergedGroupById.set(k.group.id, k.group);
    }
  }
  const activeKeyByGroupId = /* @__PURE__ */ new Map();
  for (const k of keysList) {
    if (!k || typeof k.group_id !== "number") continue;
    const isKeyActive = String(k.status || "active").toLowerCase() === "active";
    if (!isKeyActive) continue;
    if (!activeKeyByGroupId.has(k.group_id)) {
      activeKeyByGroupId.set(k.group_id, k);
    }
  }
  const platformRank = {
    openai: 1,
    anthropic: 2,
    antigravity: 3,
    grok: 4,
    gemini: 5
  };
  const sortedGroups = Array.from(mergedGroupById.values()).sort((a, b) => {
    const pa = platformRank[normalizePlatformKey(a.platform, a.name)] ?? 99;
    const pb = platformRank[normalizePlatformKey(b.platform, b.name)] ?? 99;
    if (pa !== pb) return pa - pb;
    return String(a.name || "").localeCompare(String(b.name || ""));
  });
  const usedIds = /* @__PURE__ */ new Set();
  const out = [];
  for (const g of sortedGroups) {
    const providerId = deriveProviderIdForGroup(g, usedIds);
    const presentation = getPlatformPresentation(g.platform, g.name);
    const activeKey = activeKeyByGroupId.get(g.id) || null;
    const localKeyVal = typeof localKeys[providerId] === "string" ? localKeys[providerId].trim() : "";
    const apiKeyVal = typeof (activeKey == null ? void 0 : activeKey.key) === "string" ? activeKey.key.trim() : "";
    const effectiveKey = apiKeyVal || localKeyVal;
    const hasActiveKey = Boolean(activeKey || localKeyVal);
    const groupStatus = String(g.status || "active").toLowerCase();
    const isGroupActive = groupStatus === "active";
    const enabled = isGroupActive && hasActiveKey;
    let disabledReason = null;
    if (!isGroupActive) {
      disabledReason = `Grupo inativo na conta (${groupStatus})`;
    } else if (!hasActiveKey) {
      disabledReason = "Sem chave ativa vinculada a este grupo";
    }
    const overrideRate = ratesMap[String(g.id)];
    const rateMultiplier = typeof overrideRate === "number" && Number.isFinite(overrideRate) && overrideRate > 0 ? overrideRate : typeof g.rate_multiplier === "number" && Number.isFinite(g.rate_multiplier) && g.rate_multiplier > 0 ? g.rate_multiplier : 1;
    const cleanName = String(g.name || presentation.label).trim() || presentation.label;
    const displayName = cleanName.toLowerCase().startsWith("nexusmind") ? cleanName : `NexusMind ${cleanName}`;
    out.push({
      id: providerId,
      groupId: g.id,
      platformKey: presentation.platformKey,
      platformLabel: presentation.label,
      groupName: cleanName,
      displayName,
      description: String(g.description || "").trim() || `Grupo ${cleanName} (${presentation.label}) via NexusMind Gateway`,
      logoKey: presentation.logoKey,
      accentToken: presentation.accentToken,
      accentSoftToken: presentation.accentSoftToken,
      accentBorderToken: presentation.accentBorderToken,
      rateMultiplier,
      subscriptionType: String(g.subscription_type || "standard"),
      isExclusive: Boolean(g.is_exclusive),
      status: groupStatus,
      hasActiveKey,
      enabled,
      disabledReason,
      activeKeyId: (activeKey == null ? void 0 : activeKey.id) ?? null,
      activeKeyName: (activeKey == null ? void 0 : activeKey.name) ?? null,
      defaultKey: effectiveKey,
      defaultModel: presentation.defaultModel,
      defaultCtx: presentation.defaultCtx,
      defaultOut: presentation.defaultOut,
      engine: presentation.engine,
      baseUrl: presentation.baseUrl,
      nativeBaseUrl: presentation.nativeBaseUrl,
      piApi: presentation.piApi,
      piBaseUrl: presentation.piBaseUrl,
      apiKeyEnv: presentation.apiKeyEnv,
      isGenericPlatform: presentation.isGeneric,
      isOfflineFallback: false
    });
  }
  return out;
}
function getOfflineFallbackGroups(localKeys = {}) {
  const seeds = [
    { id: "nexusmind_openai", platform: "openai", name: "Saldo OpenAI" },
    { id: "nexusmind_anthropic", platform: "anthropic", name: "Saldo Claude" },
    { id: "nexusmind_antigravity", platform: "antigravity", name: "Antigravity-Saldo" },
    { id: "nexusmind_grok", platform: "grok", name: "Grok" },
    { id: "nexusmind_gemini", platform: "gemini", name: "Gemini-Saldo" }
  ];
  return seeds.map((seed) => {
    const pres = getPlatformPresentation(seed.platform, seed.name);
    const localKey = typeof localKeys[seed.id] === "string" ? localKeys[seed.id].trim() : "";
    const hasKey = Boolean(localKey);
    return {
      id: seed.id,
      groupId: null,
      platformKey: pres.platformKey,
      platformLabel: pres.label,
      groupName: seed.name,
      displayName: `NexusMind ${seed.name}`,
      description: `${seed.name} (modo offline — sem conexão)`,
      logoKey: pres.logoKey,
      accentToken: pres.accentToken,
      accentSoftToken: pres.accentSoftToken,
      accentBorderToken: pres.accentBorderToken,
      rateMultiplier: 1,
      subscriptionType: "standard",
      isExclusive: false,
      status: "offline",
      hasActiveKey: hasKey,
      enabled: hasKey,
      disabledReason: hasKey ? null : "Sem conexão e sem chave local em auth.json",
      activeKeyId: null,
      activeKeyName: null,
      defaultKey: localKey,
      defaultModel: pres.defaultModel,
      defaultCtx: pres.defaultCtx,
      defaultOut: pres.defaultOut,
      engine: pres.engine,
      baseUrl: pres.baseUrl,
      nativeBaseUrl: pres.nativeBaseUrl,
      piApi: pres.piApi,
      piBaseUrl: pres.piBaseUrl,
      apiKeyEnv: pres.apiKeyEnv,
      isGenericPlatform: pres.isGeneric,
      isOfflineFallback: true
    };
  });
}
function accountGroupsToMap(groups) {
  const map = {};
  for (const g of groups) {
    if (g == null ? void 0 : g.id) map[g.id] = g;
  }
  return map;
}
async function loadAccountGroups(ctx, options) {
  var _a;
  const resolvedToken = await options.getToken();
  const useMcp = shouldUseMcp(resolvedToken, options.preferMcp);
  let groupsRes;
  let keysRes;
  let ratesRes = null;
  if (useMcp) {
    const mcpClient = createNexusMindMcpClient(ctx, {
      mcpUrl: options.mcpUrl,
      getToken: () => resolvedToken,
      storage: options.storage,
      timeoutMs: options.timeoutMs,
      now: options.now ? () => options.now().getTime() : void 0
    });
    const [gRes, kRes] = await Promise.all([
      mcpClient.listGroups(),
      mcpClient.listApiKeys({ page: 1, page_size: 100 })
    ]);
    groupsRes = gRes;
    keysRes = kRes;
  } else {
    const client = createNexusMindApiClient(ctx, {
      baseUrl: options.baseUrl,
      getToken: () => resolvedToken,
      storage: options.storage,
      timeoutMs: options.timeoutMs,
      now: options.now
    });
    const [gRes, kRes, rRes] = await Promise.all([
      client.listAvailableGroups(),
      client.listApiKeys({ page: 1, page_size: 100 }),
      client.getUserGroupRates()
    ]);
    groupsRes = gRes;
    keysRes = kRes;
    ratesRes = rRes;
  }
  const rawGroups = Array.isArray(groupsRes.data) ? groupsRes.data : [];
  const rawKeys = Array.isArray((_a = keysRes.data) == null ? void 0 : _a.items) ? keysRes.data.items : [];
  const rawRates = (ratesRes == null ? void 0 : ratesRes.data) && typeof ratesRes.data === "object" ? ratesRes.data : null;
  const bothFailed = (groupsRes.status === "error" || groupsRes.status === "empty") && rawGroups.length === 0 && rawKeys.length === 0;
  if (bothFailed) {
    return {
      status: groupsRes.status === "error" ? "error" : "empty",
      data: null,
      fetched_at: groupsRes.fetched_at || keysRes.fetched_at || null,
      source: groupsRes.source,
      route: useMcp ? "mcp:user_list_groups" : "/groups/available",
      error: groupsRes.error || keysRes.error
    };
  }
  const built = buildAccountGroupsFromApi({
    groups: rawGroups,
    keys: rawKeys,
    rates: rawRates,
    localKeys: options.localKeys
  });
  const isAnyStale = groupsRes.status === "stale" || keysRes.status === "stale";
  const status = built.length === 0 ? "empty" : isAnyStale ? "stale" : "live";
  return {
    status,
    data: built,
    fetched_at: groupsRes.fetched_at || keysRes.fetched_at || (options.now ? options.now() : /* @__PURE__ */ new Date()).toISOString(),
    source: groupsRes.source !== "none" ? groupsRes.source : keysRes.source,
    route: useMcp ? "mcp:user_list_groups" : "/groups/available",
    ...groupsRes.error || keysRes.error ? { error: groupsRes.error || keysRes.error } : {}
  };
}
function buildDynamicSyncProviders(groups) {
  const out = {};
  for (const g of groups) {
    if (!(g == null ? void 0 : g.id)) continue;
    out[g.id] = {
      id: g.id,
      groupName: g.groupName,
      platform: g.platformKey,
      engine: g.engine,
      api_key_env: g.apiKeyEnv,
      base_url: g.baseUrl,
      ...g.nativeBaseUrl ? { native_base_url: g.nativeBaseUrl } : {},
      display_name: g.displayName,
      description: g.description,
      default_ctx: g.defaultCtx,
      default_out: g.defaultOut,
      default_model: g.defaultModel,
      pi_api: g.piApi,
      pi_baseUrl: g.piBaseUrl,
      rate_multiplier: g.rateMultiplier,
      enabled: g.enabled
    };
  }
  return out;
}
const MODEL_CATALOG_STORAGE_KEY = "nm_model_catalog_snapshot_v1";
const CATALOG_STALE_MS = 5 * 60 * 1e3;
const CATALOG_POLL_INTERVAL_MS = 10 * 60 * 1e3;
const MISSING_LOCAL_SECRET_WARNING = "chave sem segredo neste computador";
const PI_RESTART_NOTICE = "o Pi vê as mudanças depois de reiniciar o Buzz";
let activeCatalogSnapshot = null;
function setActiveCatalogSnapshot(snapshot) {
  activeCatalogSnapshot = snapshot;
}
function getActiveCatalogSnapshot() {
  return activeCatalogSnapshot;
}
const SHA256_K = new Uint32Array([
  1116352408,
  1899447441,
  3049323471,
  3921009573,
  961987163,
  1508970993,
  2453635748,
  2870763221,
  3624381080,
  310598401,
  607225278,
  1426881987,
  1925078388,
  2162078206,
  2614888103,
  3248222580,
  3835390401,
  4022224774,
  264347078,
  604807628,
  770255983,
  1249150122,
  1555081692,
  1996064986,
  2554220882,
  2821834349,
  2952996808,
  3210313671,
  3336571891,
  3584528711,
  113926993,
  338241895,
  666307205,
  773529912,
  1294757372,
  1396182291,
  1695183700,
  1986661051,
  2177026350,
  2456956037,
  2730485921,
  2820302411,
  3259730800,
  3345764771,
  3516065817,
  3600352804,
  4094571909,
  275423344,
  430227734,
  506948616,
  659060556,
  883997877,
  958139571,
  1322822218,
  1537002063,
  1747873779,
  1955562222,
  2024104815,
  2227730452,
  2361852424,
  2428436474,
  2756734187,
  3204031479,
  3329325298
]);
function utf8Bytes(str) {
  if (typeof TextEncoder !== "undefined") {
    return new TextEncoder().encode(str);
  }
  const bytes = [];
  for (let i = 0; i < str.length; i++) {
    let c = str.charCodeAt(i);
    if (c < 128) bytes.push(c);
    else if (c < 2048) bytes.push(192 | c >> 6, 128 | c & 63);
    else bytes.push(224 | c >> 12, 128 | c >> 6 & 63, 128 | c & 63);
  }
  return new Uint8Array(bytes);
}
function sha256Hex(input) {
  const bytes = utf8Bytes(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 128;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 4294967296), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);
  let h0 = 1779033703;
  let h1 = 3144134277;
  let h2 = 1013904242;
  let h3 = 2773480762;
  let h4 = 1359893119;
  let h5 = 2600822924;
  let h6 = 528734635;
  let h7 = 1541459225;
  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = (w[i - 15] >>> 7 | w[i - 15] << 25) ^ (w[i - 15] >>> 18 | w[i - 15] << 14) ^ w[i - 15] >>> 3;
      const s1 = (w[i - 2] >>> 17 | w[i - 2] << 15) ^ (w[i - 2] >>> 19 | w[i - 2] << 13) ^ w[i - 2] >>> 10;
      w[i] = w[i - 16] + s0 + w[i - 7] + s1 >>> 0;
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = (e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7);
      const ch = e & f ^ ~e & g;
      const temp1 = h + S1 + ch + SHA256_K[i] + w[i] >>> 0;
      const S0 = (a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10);
      const maj = a & b ^ a & c ^ b & c;
      const temp2 = S0 + maj >>> 0;
      h = g;
      g = f;
      f = e;
      e = d + temp1 >>> 0;
      d = c;
      c = b;
      b = a;
      a = temp1 + temp2 >>> 0;
    }
    h0 = h0 + a >>> 0;
    h1 = h1 + b >>> 0;
    h2 = h2 + c >>> 0;
    h3 = h3 + d >>> 0;
    h4 = h4 + e >>> 0;
    h5 = h5 + f >>> 0;
    h6 = h6 + g >>> 0;
    h7 = h7 + h >>> 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map((n) => n.toString(16).padStart(8, "0")).join("");
}
function stableStringify(value) {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((v) => stableStringify(v)).join(",")}]`;
  }
  const obj = value;
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(",")}}`;
}
function computeCatalogHash(payload) {
  const canonical = {
    keys: [...payload.keys].sort((a, b) => a.id - b.id).map((k) => ({
      id: k.id,
      name: k.name,
      status: k.status,
      group_id: k.group_id,
      expires_at: k.expires_at
    })),
    groups: [...payload.groups].sort((a, b) => a.id - b.id || a.provider_id.localeCompare(b.provider_id)).map((g) => ({
      id: g.id,
      provider_id: g.provider_id,
      name: g.name,
      platform: g.platform,
      rate_multiplier: g.rate_multiplier,
      has_key: g.has_key,
      has_local_secret: g.has_local_secret,
      accounts: g.accounts,
      models: [...g.models].sort((a, b) => a.id.localeCompare(b.id)).map((m) => ({
        id: m.id,
        price: m.price,
        context_window: m.context_window,
        max_output: m.max_output,
        input: [...m.input].sort(),
        reasoning: m.reasoning,
        available: m.available
      }))
    }))
  };
  return sha256Hex(stableStringify(canonical));
}
function toNullableFiniteNumber(val) {
  if (val === null || val === void 0 || val === "") return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}
function toPositiveFiniteNumber(val, fallback = 1) {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}
function normalizePriceSource(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (s === "litellm" || s === "models.dev" || s === "openrouter" || s === "override" || s === "channel" || s === "none") {
    return s;
  }
  return "none";
}
function normalizeModelPrice(rawPrice, groupMultiplier) {
  if (!rawPrice || typeof rawPrice !== "object") {
    return {
      input_per_mtok: null,
      output_per_mtok: null,
      cache_read_per_mtok: null,
      cache_write_per_mtok: null,
      source: "none",
      effective_multiplier: groupMultiplier
    };
  }
  const source = normalizePriceSource(rawPrice.source);
  const input = toNullableFiniteNumber(rawPrice.input_per_mtok);
  const output = toNullableFiniteNumber(rawPrice.output_per_mtok);
  const cacheRead = toNullableFiniteNumber(rawPrice.cache_read_per_mtok);
  const cacheWrite = toNullableFiniteNumber(rawPrice.cache_write_per_mtok);
  const effectiveMultiplier = toPositiveFiniteNumber(rawPrice.effective_multiplier, groupMultiplier);
  if (source === "none" || input === null && output === null) {
    return {
      input_per_mtok: null,
      output_per_mtok: null,
      cache_read_per_mtok: null,
      cache_write_per_mtok: null,
      source: "none",
      effective_multiplier: effectiveMultiplier
    };
  }
  return {
    input_per_mtok: input,
    output_per_mtok: output,
    cache_read_per_mtok: cacheRead,
    cache_write_per_mtok: cacheWrite,
    source,
    effective_multiplier: effectiveMultiplier
  };
}
function normalizeModelEntry(rawModel, groupMultiplier) {
  const id = String(typeof rawModel === "string" ? rawModel : (rawModel == null ? void 0 : rawModel.id) || "").trim();
  if (!id) return null;
  const obj = typeof rawModel === "object" && rawModel !== null ? rawModel : {};
  const inputArr = Array.isArray(obj.input) ? obj.input.map((v) => String(v || "").trim()).filter(Boolean) : [];
  const thinkingArr = Array.isArray(obj.thinking_levels) ? obj.thinking_levels.map((v) => String(v || "").trim()).filter(Boolean) : void 0;
  return {
    id,
    ...typeof obj.name === "string" && obj.name.trim() ? { name: obj.name.trim() } : {},
    price: normalizeModelPrice(obj.price, groupMultiplier),
    context_window: toNullableFiniteNumber(obj.context_window ?? obj.contextWindow),
    max_output: toNullableFiniteNumber(obj.max_output ?? obj.maxTokens),
    input: inputArr,
    reasoning: typeof obj.reasoning === "boolean" ? obj.reasoning : null,
    available: typeof obj.available === "boolean" ? obj.available : true,
    ...thinkingArr && thinkingArr.length > 0 ? { thinking_levels: thinkingArr } : {},
    ...typeof obj.tier === "string" && obj.tier.trim() ? { tier: obj.tier.trim() } : {}
  };
}
function buildLocalKeyIndex(rawLocalKeys) {
  const byProviderId = /* @__PURE__ */ new Map();
  const byGroupId = /* @__PURE__ */ new Map();
  const byKeyId = /* @__PURE__ */ new Map();
  if (!rawLocalKeys) {
    return { byProviderId, byGroupId, byKeyId };
  }
  if (Array.isArray(rawLocalKeys)) {
    for (const entry of rawLocalKeys) {
      const secret = String((entry == null ? void 0 : entry.secret) || "").trim();
      if (!secret) continue;
      if (entry.providerId) byProviderId.set(String(entry.providerId).trim(), secret);
      if (typeof entry.groupId === "number" && Number.isFinite(entry.groupId)) {
        byGroupId.set(entry.groupId, secret);
      }
      if (typeof entry.keyId === "number" && Number.isFinite(entry.keyId)) {
        byKeyId.set(entry.keyId, secret);
      }
    }
    return { byProviderId, byGroupId, byKeyId };
  }
  for (const [k, v] of Object.entries(rawLocalKeys)) {
    const secret = String(v || "").trim();
    if (!secret) continue;
    byProviderId.set(k.trim(), secret);
  }
  return { byProviderId, byGroupId, byKeyId };
}
function maskKeyHint(rawKey, existingHint) {
  if (existingHint && String(existingHint).trim()) return String(existingHint).trim();
  const s = String(rawKey || "").trim();
  if (!s) return "";
  if (s.length <= 10) return `${s.slice(0, 3)}…`;
  return `${s.slice(0, 6)}…${s.slice(-4)}`;
}
function normalizeMcpCatalogPayload(raw, opts = {}) {
  const nowIso = opts.nowIso || (/* @__PURE__ */ new Date()).toISOString();
  const localIdx = buildLocalKeyIndex(opts.localKeys);
  const rawKeys = Array.isArray(raw == null ? void 0 : raw.keys) ? raw.keys : [];
  const rawGroups = Array.isArray(raw == null ? void 0 : raw.groups) ? raw.groups : [];
  const usedProviderIds = /* @__PURE__ */ new Set();
  const providerIdByGroupId = /* @__PURE__ */ new Map();
  const sortedRawGroups = [...rawGroups].sort((a, b) => Number((a == null ? void 0 : a.id) ?? 0) - Number((b == null ? void 0 : b.id) ?? 0));
  for (const rg of sortedRawGroups) {
    const gid = Number(rg == null ? void 0 : rg.id);
    if (!Number.isFinite(gid)) continue;
    const explicitProvider = typeof (rg == null ? void 0 : rg.provider_id) === "string" && rg.provider_id.trim() ? rg.provider_id.trim() : null;
    if (explicitProvider && !usedProviderIds.has(explicitProvider)) {
      usedProviderIds.add(explicitProvider);
      providerIdByGroupId.set(gid, explicitProvider);
    } else {
      const derived = deriveProviderIdForGroup(
        { id: gid, name: String((rg == null ? void 0 : rg.name) || ""), platform: String((rg == null ? void 0 : rg.platform) || "") },
        usedProviderIds
      );
      providerIdByGroupId.set(gid, derived);
    }
  }
  const keys = rawKeys.filter((k) => k && typeof k === "object").map((k) => {
    const id = Number(k.id);
    const gid = typeof k.group_id === "number" && Number.isFinite(k.group_id) ? k.group_id : null;
    const providerId = gid !== null ? providerIdByGroupId.get(gid) : void 0;
    const hasLocalSecret = Boolean(
      localIdx.byKeyId.has(id) || gid !== null && localIdx.byGroupId.has(gid) || providerId && localIdx.byProviderId.has(providerId)
    );
    return {
      id: Number.isFinite(id) ? id : 0,
      name: String(k.name || "").trim() || `Chave #${id}`,
      status: String(k.status || "active").trim().toLowerCase(),
      key_hint: maskKeyHint(null, k.key_hint),
      group_id: gid,
      expires_at: typeof k.expires_at === "string" ? k.expires_at : null,
      has_local_secret: hasLocalSecret
    };
  });
  const keysByGroupId = /* @__PURE__ */ new Map();
  for (const k of keys) {
    if (k.group_id === null) continue;
    const list = keysByGroupId.get(k.group_id) || [];
    list.push(k);
    keysByGroupId.set(k.group_id, list);
  }
  const groups = sortedRawGroups.filter((g) => g && typeof g === "object").map((g) => {
    const gid = Number(g.id);
    const name = String(g.name || "").trim() || `Grupo #${gid}`;
    const platform = normalizePlatformKey(g.platform, name);
    const providerId = providerIdByGroupId.get(gid) || deriveProviderIdForGroup({ id: gid, name, platform }, usedProviderIds);
    const rateMultiplier = toPositiveFiniteNumber(g.rate_multiplier, 1);
    const groupKeys = keysByGroupId.get(gid) || [];
    const hasActiveKey = groupKeys.some((k) => k.status === "active");
    const hasKey = typeof g.has_key === "boolean" ? g.has_key : hasActiveKey;
    const hasLocalSecret = Boolean(
      localIdx.byProviderId.has(providerId) || localIdx.byGroupId.has(gid) || groupKeys.some((k) => k.has_local_secret)
    );
    const needsKeyPaste = hasKey && !hasLocalSecret;
    const warning = needsKeyPaste ? MISSING_LOCAL_SECRET_WARNING : null;
    const rawModels = Array.isArray(g.models) ? g.models : [];
    const dedupedModels = /* @__PURE__ */ new Map();
    for (const rm of rawModels) {
      const normalized = normalizeModelEntry(rm, rateMultiplier);
      if (normalized && !dedupedModels.has(normalized.id)) {
        dedupedModels.set(normalized.id, normalized);
      }
    }
    const rawEndpoints = g.endpoints && typeof g.endpoints === "object" ? g.endpoints : {};
    const endpoints = {
      openai: typeof rawEndpoints.openai === "string" && rawEndpoints.openai.trim() ? rawEndpoints.openai.trim() : GATEWAY_OPENAI_BASE_URL,
      anthropic: typeof rawEndpoints.anthropic === "string" && rawEndpoints.anthropic.trim() ? rawEndpoints.anthropic.trim() : GATEWAY_ANTHROPIC_BASE_URL,
      ...typeof rawEndpoints.gemini === "string" && rawEndpoints.gemini.trim() ? { gemini: rawEndpoints.gemini.trim() } : platform === "gemini" ? { gemini: GATEWAY_GEMINI_NATIVE_BASE_URL } : {}
    };
    const rawAccounts = g.accounts && typeof g.accounts === "object" ? g.accounts : null;
    const accounts = rawAccounts ? {
      active: Math.max(0, Number(rawAccounts.active) || 0),
      rate_limited: Math.max(0, Number(rawAccounts.rate_limited) || 0),
      error: Math.max(0, Number(rawAccounts.error) || 0)
    } : null;
    return {
      id: Number.isFinite(gid) ? gid : 0,
      provider_id: providerId,
      name,
      platform,
      rate_multiplier: rateMultiplier,
      has_key: hasKey,
      has_local_secret: hasLocalSecret,
      warning,
      needs_key_paste: needsKeyPaste,
      endpoints,
      accounts,
      models: Array.from(dedupedModels.values()).sort((a, b) => a.id.localeCompare(b.id)),
      keys: groupKeys
    };
  });
  const serverHash = typeof (raw == null ? void 0 : raw.hash) === "string" && raw.hash.trim() ? raw.hash.trim() : "";
  const hash = serverHash || computeCatalogHash({ keys, groups });
  const generatedAt = typeof (raw == null ? void 0 : raw.generated_at) === "string" && raw.generated_at.trim() ? raw.generated_at.trim() : nowIso;
  return {
    generated_at: generatedAt,
    synced_at: nowIso,
    hash,
    source: opts.source ?? "mcp",
    keys,
    groups
  };
}
function createEmptyCatalogDiff() {
  return {
    hasChanges: false,
    affectsPi: false,
    groupsAdded: [],
    groupsRemoved: [],
    keysAdded: [],
    keysRemoved: [],
    groupDiffs: [],
    totalModelsAdded: 0,
    totalModelsRemoved: 0,
    totalPriceChanges: 0,
    totalUnavailable: 0
  };
}
function pricesDiffer(a, b) {
  return a.input_per_mtok !== b.input_per_mtok || a.output_per_mtok !== b.output_per_mtok || a.cache_read_per_mtok !== b.cache_read_per_mtok || a.cache_write_per_mtok !== b.cache_write_per_mtok || a.source !== b.source;
}
function computeCatalogDiff(prev, next) {
  if (!prev) {
    const groupsAdded2 = next.groups.map((g) => ({
      id: g.id,
      providerId: g.provider_id,
      name: g.name,
      modelCount: g.models.length
    }));
    const keysAdded2 = next.keys.map((k) => ({ id: k.id, name: k.name, groupId: k.group_id }));
    const totalModelsAdded2 = next.groups.reduce((acc, g) => acc + g.models.length, 0);
    const totalUnavailable2 = next.groups.reduce(
      (acc, g) => acc + g.models.filter((m) => !m.available).length,
      0
    );
    const hasChanges2 = groupsAdded2.length > 0 || keysAdded2.length > 0 || totalModelsAdded2 > 0;
    return {
      hasChanges: hasChanges2,
      affectsPi: totalModelsAdded2 > 0 || groupsAdded2.length > 0,
      groupsAdded: groupsAdded2,
      groupsRemoved: [],
      keysAdded: keysAdded2,
      keysRemoved: [],
      groupDiffs: [],
      totalModelsAdded: totalModelsAdded2,
      totalModelsRemoved: 0,
      totalPriceChanges: 0,
      totalUnavailable: totalUnavailable2
    };
  }
  const prevGroupsById = /* @__PURE__ */ new Map();
  for (const g of prev.groups) prevGroupsById.set(g.id, g);
  const nextGroupsById = /* @__PURE__ */ new Map();
  for (const g of next.groups) nextGroupsById.set(g.id, g);
  const prevKeysById = /* @__PURE__ */ new Map();
  for (const k of prev.keys) prevKeysById.set(k.id, k);
  const nextKeysById = /* @__PURE__ */ new Map();
  for (const k of next.keys) nextKeysById.set(k.id, k);
  const groupsAdded = [];
  const groupsRemoved = [];
  const keysAdded = [];
  const keysRemoved = [];
  const groupDiffs = [];
  for (const k of next.keys) {
    if (!prevKeysById.has(k.id)) {
      keysAdded.push({ id: k.id, name: k.name, groupId: k.group_id });
    }
  }
  for (const k of prev.keys) {
    if (!nextKeysById.has(k.id)) {
      keysRemoved.push({ id: k.id, name: k.name, groupId: k.group_id });
    }
  }
  let totalModelsAdded = 0;
  let totalModelsRemoved = 0;
  let totalPriceChanges = 0;
  let totalUnavailable = 0;
  for (const ng of next.groups) {
    const pg = prevGroupsById.get(ng.id);
    if (!pg) {
      groupsAdded.push({
        id: ng.id,
        providerId: ng.provider_id,
        name: ng.name,
        modelCount: ng.models.length
      });
      totalModelsAdded += ng.models.length;
      totalUnavailable += ng.models.filter((m) => !m.available).length;
      continue;
    }
    const prevModels = /* @__PURE__ */ new Map();
    for (const m of pg.models) prevModels.set(m.id, m);
    const nextModels = /* @__PURE__ */ new Map();
    for (const m of ng.models) nextModels.set(m.id, m);
    const modelsAdded = [];
    const modelsRemoved = [];
    const priceChanges = [];
    const becameUnavailable = [];
    const becameAvailable = [];
    for (const nm of ng.models) {
      const pm = prevModels.get(nm.id);
      if (!pm) {
        modelsAdded.push(nm.id);
        if (!nm.available) becameUnavailable.push(nm.id);
      } else {
        if (pricesDiffer(pm.price, nm.price)) {
          priceChanges.push({
            modelId: nm.id,
            beforeInput: pm.price.input_per_mtok,
            afterInput: nm.price.input_per_mtok,
            beforeOutput: pm.price.output_per_mtok,
            afterOutput: nm.price.output_per_mtok
          });
        }
        if (pm.available && !nm.available) {
          becameUnavailable.push(nm.id);
        } else if (!pm.available && nm.available) {
          becameAvailable.push(nm.id);
        }
      }
    }
    for (const pm of pg.models) {
      if (!nextModels.has(pm.id)) {
        modelsRemoved.push(pm.id);
      }
    }
    if (modelsAdded.length > 0 || modelsRemoved.length > 0 || priceChanges.length > 0 || becameUnavailable.length > 0 || becameAvailable.length > 0) {
      groupDiffs.push({
        groupId: ng.id,
        providerId: ng.provider_id,
        groupName: ng.name,
        modelsAdded,
        modelsRemoved,
        priceChanges,
        becameUnavailable,
        becameAvailable
      });
      totalModelsAdded += modelsAdded.length;
      totalModelsRemoved += modelsRemoved.length;
      totalPriceChanges += priceChanges.length;
      totalUnavailable += becameUnavailable.length;
    }
  }
  for (const pg of prev.groups) {
    if (!nextGroupsById.has(pg.id)) {
      groupsRemoved.push({ id: pg.id, providerId: pg.provider_id, name: pg.name });
      totalModelsRemoved += pg.models.length;
    }
  }
  const hasChanges = groupsAdded.length > 0 || groupsRemoved.length > 0 || keysAdded.length > 0 || keysRemoved.length > 0 || groupDiffs.length > 0;
  const affectsPi = groupsAdded.length > 0 || groupsRemoved.length > 0 || totalModelsAdded > 0 || totalModelsRemoved > 0 || totalPriceChanges > 0 || groupDiffs.some((gd) => gd.becameUnavailable.length > 0 || gd.becameAvailable.length > 0);
  return {
    hasChanges,
    affectsPi,
    groupsAdded,
    groupsRemoved,
    keysAdded,
    keysRemoved,
    groupDiffs,
    totalModelsAdded,
    totalModelsRemoved,
    totalPriceChanges,
    totalUnavailable
  };
}
function formatCatalogDiffBanner(diff) {
  if (!diff.hasChanges) return null;
  const segments = [];
  for (const g of diff.groupsAdded) {
    segments.push(
      g.modelCount > 0 ? `+grupo ${g.name} (${g.modelCount} ${g.modelCount === 1 ? "modelo" : "modelos"})` : `+grupo ${g.name}`
    );
  }
  for (const g of diff.groupsRemoved) {
    segments.push(`-grupo ${g.name}`);
  }
  for (const gd of diff.groupDiffs) {
    const parts = [];
    if (gd.modelsAdded.length > 0) {
      parts.push(`+${gd.modelsAdded.length} ${gd.modelsAdded.length === 1 ? "modelo" : "modelos"}`);
    }
    if (gd.modelsRemoved.length > 0) {
      parts.push(`-${gd.modelsRemoved.length} ${gd.modelsRemoved.length === 1 ? "modelo" : "modelos"}`);
    }
    if (gd.priceChanges.length > 0) {
      parts.push(
        `${gd.priceChanges.length} ${gd.priceChanges.length === 1 ? "preço atualizado" : "preços atualizados"}`
      );
    }
    if (gd.becameUnavailable.length > 0) {
      parts.push(
        `${gd.becameUnavailable.length} ${gd.becameUnavailable.length === 1 ? "indisponível" : "indisponíveis"}`
      );
    }
    if (gd.becameAvailable.length > 0) {
      parts.push(
        `${gd.becameAvailable.length} ${gd.becameAvailable.length === 1 ? "reativado" : "reativados"}`
      );
    }
    if (parts.length > 0) {
      segments.push(`${gd.groupName}: ${parts.join(", ")}`);
    }
  }
  if (segments.length === 0) {
    if (diff.keysAdded.length > 0) {
      segments.push(`+${diff.keysAdded.length} ${diff.keysAdded.length === 1 ? "chave" : "chaves"}`);
    }
    if (diff.keysRemoved.length > 0) {
      segments.push(`-${diff.keysRemoved.length} ${diff.keysRemoved.length === 1 ? "chave" : "chaves"}`);
    }
  }
  if (segments.length === 0) return null;
  const summary = segments.slice(0, 3).join(" · ") + (segments.length > 3 ? ` (+${segments.length - 3})` : "");
  return diff.affectsPi ? `${summary} — ${PI_RESTART_NOTICE}` : summary;
}
function buildPiCatalogJson(snapshot, opts = {}) {
  const providers = [];
  for (const group of snapshot.groups) {
    if (!group.models || group.models.length === 0) continue;
    const platform = normalizePlatformKey(group.platform, group.name);
    const isAnthropic = platform === "anthropic";
    const api = isAnthropic ? "anthropic-messages" : "openai-completions";
    const baseUrl = isAnthropic ? group.endpoints.anthropic || GATEWAY_ANTHROPIC_BASE_URL : group.endpoints.openai || GATEWAY_OPENAI_BASE_URL;
    const models = group.models.filter((m) => m.available !== false).map((m) => {
      const spec = {
        id: m.id,
        name: m.name || m.id
      };
      if (typeof m.context_window === "number" && Number.isFinite(m.context_window) && m.context_window > 0) {
        spec.contextWindow = m.context_window;
      }
      if (typeof m.max_output === "number" && Number.isFinite(m.max_output) && m.max_output > 0) {
        spec.maxTokens = m.max_output;
      }
      if (typeof m.reasoning === "boolean") {
        spec.reasoning = m.reasoning;
      }
      if (Array.isArray(m.thinking_levels) && m.thinking_levels.length > 0) {
        spec.thinkingLevels = [...m.thinking_levels];
      }
      if (Array.isArray(m.input) && m.input.length > 0) {
        spec.input = [...m.input];
      }
      if (m.price.source !== "none" && m.price.input_per_mtok !== null && m.price.output_per_mtok !== null) {
        spec.cost = {
          input: m.price.input_per_mtok,
          output: m.price.output_per_mtok,
          ...m.price.cache_read_per_mtok !== null ? { cacheRead: m.price.cache_read_per_mtok } : {},
          ...m.price.cache_write_per_mtok !== null ? { cacheWrite: m.price.cache_write_per_mtok } : {}
        };
      }
      if (typeof m.tier === "string" && m.tier.trim()) {
        spec.tier = m.tier.trim();
      }
      return spec;
    });
    if (models.length === 0) continue;
    const displayName = group.name.toLowerCase().startsWith("nexusmind") ? group.name : `NexusMind ${group.name}`;
    providers.push({
      id: group.provider_id,
      name: displayName,
      api,
      baseUrl,
      models
    });
  }
  return {
    version: 1,
    generatedAt: snapshot.generated_at,
    source: opts.sourceVersion || "nexusmind-buzz-plugin",
    providers
  };
}
function buildGooseProvidersPayload(snapshot) {
  const out = {};
  for (const group of snapshot.groups) {
    if (!group.models || group.models.length === 0) continue;
    const pres = getPlatformPresentation(group.platform, group.name);
    const engine = pres.engine;
    const baseUrl = engine === "anthropic" ? group.endpoints.anthropic || GATEWAY_ANTHROPIC_BASE_URL : group.endpoints.openai || GATEWAY_OPENAI_BASE_URL;
    const models = group.models.filter((m) => m.available !== false).map((m) => {
      const spec = { name: m.id };
      if (typeof m.context_window === "number" && Number.isFinite(m.context_window) && m.context_window > 0) {
        spec.context_limit = m.context_window;
      }
      if (m.price.source !== "none" && m.price.input_per_mtok !== null && m.price.output_per_mtok !== null) {
        spec.input_token_cost = m.price.input_per_mtok / 1e6;
        spec.output_token_cost = m.price.output_per_mtok / 1e6;
      }
      return spec;
    });
    if (models.length === 0) continue;
    const displayName = group.name.toLowerCase().startsWith("nexusmind") ? group.name : `NexusMind ${group.name}`;
    out[`custom_${group.provider_id}`] = {
      name: `custom_${group.provider_id}`,
      engine,
      display_name: displayName,
      description: `Grupo ${group.name} (${pres.label}) via NexusMind Gateway`,
      api_key_env: pres.apiKeyEnv,
      base_url: baseUrl,
      models,
      supports_streaming: true,
      requires_auth: true
    };
  }
  return out;
}
function createDefaultTargetWriter(ctx, opts = {}) {
  return async ({ piCatalog, gooseProviders }) => {
    var _a;
    if (!((_a = ctx == null ? void 0 : ctx.host) == null ? void 0 : _a.writeFile)) {
      return { piWritten: false, gooseWritten: false, piPath: null, goosePaths: [] };
    }
    const piBase = opts.piAgentDir || "~/.pi/agent/extensions/nexusmind";
    const piPath = `${piBase.replace(/\/+$/, "")}/catalog.json`;
    const gooseBase = opts.gooseConfigDir || "~/.config/goose/custom_providers";
    let piWritten = false;
    let gooseWritten = false;
    const goosePaths = [];
    try {
      await ctx.host.writeFile(piPath, `${JSON.stringify(piCatalog, null, 2)}
`);
      piWritten = true;
    } catch (err) {
      return {
        piWritten: false,
        gooseWritten: false,
        piPath,
        goosePaths,
        error: (err == null ? void 0 : err.message) ? String(err.message) : "Falha ao gravar catalog.json do Pi"
      };
    }
    try {
      for (const [providerFileKey, spec] of Object.entries(gooseProviders)) {
        const targetPath = `${gooseBase.replace(/\/+$/, "")}/${providerFileKey}.json`;
        await ctx.host.writeFile(targetPath, `${JSON.stringify(spec, null, 2)}
`);
        goosePaths.push(targetPath);
      }
      gooseWritten = goosePaths.length > 0;
    } catch (err) {
      return {
        piWritten,
        gooseWritten: false,
        piPath,
        goosePaths,
        error: (err == null ? void 0 : err.message) ? String(err.message) : "Falha ao gravar provedores Goose"
      };
    }
    return { piWritten, gooseWritten, piPath, goosePaths };
  };
}
function getDefaultStorage() {
  try {
    if (typeof localStorage !== "undefined" && localStorage) return localStorage;
  } catch {
  }
  return null;
}
function readStoredSnapshot(storage) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(MODEL_CATALOG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && typeof parsed.hash === "string" && Array.isArray(parsed.groups)) {
      return parsed;
    }
  } catch {
  }
  return null;
}
function writeStoredSnapshot(storage, snapshot) {
  if (!storage) return;
  try {
    storage.setItem(MODEL_CATALOG_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
  }
}
async function fetchFallbackCatalog(ctx, mcpClient, localKeysRaw, nowIso) {
  var _a, _b, _c, _d;
  const [keysRes, groupsRes] = await Promise.all([
    mcpClient.listApiKeys({ page: 1, page_size: 100 }, { bypassCache: true }),
    mcpClient.listGroups({ bypassCache: true })
  ]);
  const rawKeys = Array.isArray((_a = keysRes.data) == null ? void 0 : _a.items) ? keysRes.data.items : [];
  const rawGroups = Array.isArray(groupsRes.data) ? groupsRes.data : [];
  if (keysRes.status === "error" && groupsRes.status === "error" && rawKeys.length === 0 && rawGroups.length === 0) {
    return {
      ok: false,
      error: ((_b = keysRes.error) == null ? void 0 : _b.message) || ((_c = groupsRes.error) == null ? void 0 : _c.message) || "Falha ao carregar chaves e grupos no fallback"
    };
  }
  const mergedGroups = /* @__PURE__ */ new Map();
  for (const g of rawGroups) {
    if (g && typeof g.id === "number") mergedGroups.set(g.id, g);
  }
  for (const k of rawKeys) {
    if ((k == null ? void 0 : k.group) && typeof k.group.id === "number" && !mergedGroups.has(k.group.id)) {
      mergedGroups.set(k.group.id, k.group);
    } else if (typeof (k == null ? void 0 : k.group_id) === "number" && !mergedGroups.has(k.group_id)) {
      mergedGroups.set(k.group_id, {
        id: k.group_id,
        name: k.name || `Grupo #${k.group_id}`,
        description: "",
        platform: "",
        rate_multiplier: 1,
        is_exclusive: false,
        status: "active",
        subscription_type: "standard",
        daily_limit_usd: null,
        weekly_limit_usd: null,
        monthly_limit_usd: null
      });
    }
  }
  const localIdx = buildLocalKeyIndex(localKeysRaw);
  const usedIds = /* @__PURE__ */ new Set();
  const sortedGroups = Array.from(mergedGroups.values()).sort((a, b) => a.id - b.id);
  const catalogKeys = [];
  const catalogGroups = [];
  for (const g of sortedGroups) {
    const platform = normalizePlatformKey(g.platform, g.name);
    const providerId = deriveProviderIdForGroup(g, usedIds);
    const rateMultiplier = toPositiveFiniteNumber(g.rate_multiplier, 1);
    const groupApiKeys = rawKeys.filter((k) => k && k.group_id === g.id);
    let resolvedSecret = localIdx.byProviderId.get(providerId) || localIdx.byGroupId.get(g.id) || "";
    const groupKeySummaries = groupApiKeys.map((k) => {
      const secretForKey = localIdx.byKeyId.get(k.id) || (typeof k.key === "string" && k.key.trim() ? k.key.trim() : "") || resolvedSecret;
      if (!resolvedSecret && secretForKey) {
        resolvedSecret = secretForKey;
      }
      const summary = {
        id: k.id,
        name: String(k.name || `Chave #${k.id}`),
        status: String(k.status || "active").toLowerCase(),
        key_hint: maskKeyHint(k.key, k.key_hint),
        group_id: g.id,
        expires_at: typeof k.expires_at === "string" ? k.expires_at : null,
        has_local_secret: Boolean(secretForKey)
      };
      catalogKeys.push(summary);
      return summary;
    });
    const hasActiveKey = groupKeySummaries.some((k) => k.status === "active");
    const hasKey = hasActiveKey || Boolean(resolvedSecret);
    const hasLocalSecret = Boolean(resolvedSecret);
    const needsKeyPaste = hasKey && !hasLocalSecret;
    const warning = needsKeyPaste ? MISSING_LOCAL_SECRET_WARNING : null;
    let models = [];
    if (hasLocalSecret && ((_d = ctx == null ? void 0 : ctx.host) == null ? void 0 : _d.request)) {
      try {
        const res = await ctx.host.request({
          url: `${GATEWAY_OPENAI_BASE_URL}/models`,
          method: "GET",
          headers: {
            Authorization: `Bearer ${resolvedSecret}`,
            Accept: "application/json",
            "User-Agent": "BuzzDesktop/2.3"
          },
          timeoutMs: 12e3
        });
        if (res.status >= 200 && res.status < 300 && res.body) {
          const parsed = JSON.parse(res.body);
          const list = Array.isArray(parsed == null ? void 0 : parsed.data) ? parsed.data : Array.isArray(parsed) ? parsed : [];
          const seen = /* @__PURE__ */ new Set();
          for (const item of list) {
            const id = String(typeof item === "string" ? item : (item == null ? void 0 : item.id) || "").trim();
            if (!id || seen.has(id)) continue;
            seen.add(id);
            models.push({
              id,
              price: {
                input_per_mtok: null,
                output_per_mtok: null,
                cache_read_per_mtok: null,
                cache_write_per_mtok: null,
                source: "none",
                effective_multiplier: rateMultiplier
              },
              context_window: toNullableFiniteNumber((item == null ? void 0 : item.context_window) ?? (item == null ? void 0 : item.context_length)),
              max_output: toNullableFiniteNumber((item == null ? void 0 : item.max_output) ?? (item == null ? void 0 : item.max_completion_tokens)),
              input: Array.isArray(item == null ? void 0 : item.input) ? item.input : [],
              reasoning: typeof (item == null ? void 0 : item.reasoning) === "boolean" ? item.reasoning : null,
              available: true
            });
          }
          models.sort((a, b) => a.id.localeCompare(b.id));
        }
      } catch {
      }
    }
    catalogGroups.push({
      id: g.id,
      provider_id: providerId,
      name: String(g.name || `Grupo #${g.id}`).trim(),
      platform,
      rate_multiplier: rateMultiplier,
      has_key: hasKey,
      has_local_secret: hasLocalSecret,
      warning,
      needs_key_paste: needsKeyPaste,
      endpoints: {
        openai: GATEWAY_OPENAI_BASE_URL,
        anthropic: GATEWAY_ANTHROPIC_BASE_URL,
        ...platform === "gemini" ? { gemini: GATEWAY_GEMINI_NATIVE_BASE_URL } : {}
      },
      accounts: null,
      models,
      keys: groupKeySummaries
    });
  }
  const hash = computeCatalogHash({ keys: catalogKeys, groups: catalogGroups });
  const snapshot = {
    generated_at: nowIso,
    synced_at: nowIso,
    hash,
    source: "fallback",
    keys: catalogKeys,
    groups: catalogGroups
  };
  return { ok: true, snapshot };
}
function groupsWithModels(snapshot) {
  const snap = snapshot !== void 0 ? snapshot : activeCatalogSnapshot;
  if (!snap || !Array.isArray(snap.groups)) return [];
  return snap.groups;
}
function modelsByGroup(groupIdOrProviderId, snapshot) {
  const groups = groupsWithModels(snapshot);
  const group = groups.find((g) => {
    if (typeof groupIdOrProviderId === "number") return g.id === groupIdOrProviderId;
    const key = String(groupIdOrProviderId || "").trim().toLowerCase();
    return g.provider_id.toLowerCase() === key || g.name.toLowerCase() === key || String(g.id) === key;
  });
  return group ? group.models : [];
}
function priceOf(modelId, groupIdOrProviderId, snapshot) {
  const needle = String(modelId || "").trim();
  if (!needle) return null;
  if (groupIdOrProviderId !== void 0 && groupIdOrProviderId !== null && groupIdOrProviderId !== "") {
    const models = modelsByGroup(groupIdOrProviderId, snapshot);
    const found = models.find((m) => m.id === needle);
    return found ? found.price : null;
  }
  for (const g of groupsWithModels(snapshot)) {
    const found = g.models.find((m) => m.id === needle);
    if (found) return found.price;
  }
  return null;
}
function catalogGroupsToAccountGroups(groups, localKeys = {}) {
  return (groups || []).map((g) => {
    var _a, _b, _c;
    const pres = getPlatformPresentation(g.platform, g.name);
    const activeKey = g.keys.find((k) => k.status === "active") || g.keys[0] || null;
    const localKeyVal = typeof localKeys[g.provider_id] === "string" ? localKeys[g.provider_id].trim() : "";
    const enabled = g.has_key;
    const disabledReason = !g.has_key ? "Sem chave ativa vinculada a este grupo" : g.warning || null;
    const displayName = g.name.toLowerCase().startsWith("nexusmind") ? g.name : `NexusMind ${g.name}`;
    return {
      id: g.provider_id,
      groupId: g.id,
      platformKey: pres.platformKey,
      platformLabel: pres.label,
      groupName: g.name,
      displayName,
      description: `Grupo ${g.name} (${pres.label}) · ${g.models.length} modelos`,
      logoKey: pres.logoKey,
      accentToken: pres.accentToken,
      accentSoftToken: pres.accentSoftToken,
      accentBorderToken: pres.accentBorderToken,
      rateMultiplier: g.rate_multiplier,
      subscriptionType: "standard",
      isExclusive: false,
      status: "active",
      hasActiveKey: g.has_key,
      enabled,
      disabledReason,
      activeKeyId: (activeKey == null ? void 0 : activeKey.id) ?? null,
      activeKeyName: (activeKey == null ? void 0 : activeKey.name) ?? null,
      defaultKey: localKeyVal,
      defaultModel: ((_a = g.models[0]) == null ? void 0 : _a.id) || pres.defaultModel,
      defaultCtx: ((_b = g.models[0]) == null ? void 0 : _b.context_window) || pres.defaultCtx,
      defaultOut: ((_c = g.models[0]) == null ? void 0 : _c.max_output) || pres.defaultOut,
      engine: pres.engine,
      baseUrl: g.endpoints.openai || pres.baseUrl,
      nativeBaseUrl: g.endpoints.gemini || pres.nativeBaseUrl,
      piApi: pres.piApi,
      piBaseUrl: pres.piApi === "anthropic-messages" ? g.endpoints.anthropic || pres.piBaseUrl : g.endpoints.openai || pres.piBaseUrl,
      apiKeyEnv: pres.apiKeyEnv,
      isGenericPlatform: pres.isGeneric,
      isOfflineFallback: false
    };
  });
}
function createModelCatalogService(ctx, options = {}) {
  const storage = options.storage !== void 0 ? options.storage : getDefaultStorage();
  const staleMs = options.staleMs ?? CATALOG_STALE_MS;
  const pollIntervalMs = options.pollIntervalMs ?? CATALOG_POLL_INTERVAL_MS;
  const nowFn = options.now ?? (() => Date.now());
  const targetWriter = options.targetWriter ?? createDefaultTargetWriter(ctx, {
    piAgentDir: options.piAgentDir,
    gooseConfigDir: options.gooseConfigDir
  });
  const mcpClient = options.mcpClient ?? createNexusMindMcpClient(ctx, {
    mcpUrl: options.mcpUrl,
    getToken: options.getToken ?? (() => null),
    storage,
    now: nowFn
  });
  let currentSnapshot = readStoredSnapshot(storage);
  if (currentSnapshot) {
    setActiveCatalogSnapshot(currentSnapshot);
  }
  let inFlightPromise = null;
  let pollTimer = null;
  const listeners = /* @__PURE__ */ new Set();
  const emit = (result) => {
    for (const fn of listeners) {
      try {
        fn(result);
      } catch {
      }
    }
  };
  const isStale = () => {
    if (!(currentSnapshot == null ? void 0 : currentSnapshot.synced_at)) return true;
    const syncedMs = Date.parse(currentSnapshot.synced_at);
    if (!Number.isFinite(syncedMs)) return true;
    return nowFn() - syncedMs >= staleMs;
  };
  async function runSync(opts = {}) {
    var _a, _b, _c;
    const force = Boolean(opts.force);
    const reason = opts.reason ?? (force ? "manual" : "open");
    if (reason === "open" && !force && currentSnapshot && !isStale()) {
      return {
        status: "fresh",
        reason,
        source: "cache",
        unchanged: true,
        filesWritten: false,
        snapshot: currentSnapshot,
        diff: createEmptyCatalogDiff(),
        banner: null,
        writeResult: null
      };
    }
    const nowIso = new Date(nowFn()).toISOString();
    const localKeys = options.getLocalKeys ? await Promise.resolve(options.getLocalKeys()).catch(() => ({})) : {};
    const prevSnapshot = currentSnapshot;
    const ifNoneMatch = !force && (prevSnapshot == null ? void 0 : prevSnapshot.hash) ? prevSnapshot.hash : void 0;
    let nextSnapshot = null;
    let usedFallback = false;
    if (!options.forceFallback) {
      const mcpRes = await mcpClient.getModelCatalog(
        ifNoneMatch ? { if_none_match: ifNoneMatch } : {},
        { bypassCache: true }
      );
      if (mcpRes.status === "live" && mcpRes.data) {
        const raw = mcpRes.data;
        if (raw && typeof raw === "object" && raw.unchanged === true && prevSnapshot) {
          const refreshed = {
            ...prevSnapshot,
            synced_at: nowIso
          };
          currentSnapshot = refreshed;
          setActiveCatalogSnapshot(refreshed);
          writeStoredSnapshot(storage, refreshed);
          const result2 = {
            status: "unchanged",
            reason,
            source: "mcp",
            unchanged: true,
            filesWritten: false,
            snapshot: refreshed,
            diff: createEmptyCatalogDiff(),
            banner: null,
            writeResult: null
          };
          emit(result2);
          return result2;
        }
        nextSnapshot = normalizeMcpCatalogPayload(raw, {
          localKeys,
          nowIso,
          source: "mcp"
        });
      } else if (mcpRes.status === "error" && isMcpToolNotFoundError((_a = mcpRes.error) == null ? void 0 : _a.http_status, (_b = mcpRes.error) == null ? void 0 : _b.message)) {
        usedFallback = true;
      } else {
        const result2 = {
          status: "error",
          reason,
          source: "none",
          unchanged: true,
          filesWritten: false,
          snapshot: prevSnapshot,
          diff: createEmptyCatalogDiff(),
          banner: null,
          writeResult: null,
          error: ((_c = mcpRes.error) == null ? void 0 : _c.message) || "Falha ao sincronizar catálogo via MCP"
        };
        emit(result2);
        return result2;
      }
    } else {
      usedFallback = true;
    }
    if (usedFallback) {
      const fb = await fetchFallbackCatalog(ctx, mcpClient, localKeys, nowIso);
      if (!fb.ok) {
        const result2 = {
          status: "error",
          reason,
          source: "none",
          unchanged: true,
          filesWritten: false,
          snapshot: prevSnapshot,
          diff: createEmptyCatalogDiff(),
          banner: null,
          writeResult: null,
          error: fb.error
        };
        emit(result2);
        return result2;
      }
      nextSnapshot = fb.snapshot;
    }
    if (!nextSnapshot) {
      const result2 = {
        status: "error",
        reason,
        source: "none",
        unchanged: true,
        filesWritten: false,
        snapshot: prevSnapshot,
        diff: createEmptyCatalogDiff(),
        banner: null,
        writeResult: null,
        error: "Catálogo vazio ou inválido"
      };
      emit(result2);
      return result2;
    }
    if (prevSnapshot && prevSnapshot.hash === nextSnapshot.hash) {
      const refreshed = {
        ...prevSnapshot,
        synced_at: nowIso
      };
      currentSnapshot = refreshed;
      setActiveCatalogSnapshot(refreshed);
      writeStoredSnapshot(storage, refreshed);
      const result2 = {
        status: "unchanged",
        reason,
        source: nextSnapshot.source,
        unchanged: true,
        filesWritten: false,
        snapshot: refreshed,
        diff: createEmptyCatalogDiff(),
        banner: null,
        writeResult: null
      };
      emit(result2);
      return result2;
    }
    const diff = computeCatalogDiff(prevSnapshot, nextSnapshot);
    const piCatalog = buildPiCatalogJson(nextSnapshot, {
      sourceVersion: options.sourceVersion
    });
    const gooseProviders = buildGooseProvidersPayload(nextSnapshot);
    const writeResult = await targetWriter({
      snapshot: nextSnapshot,
      piCatalog,
      gooseProviders
    });
    currentSnapshot = nextSnapshot;
    setActiveCatalogSnapshot(nextSnapshot);
    writeStoredSnapshot(storage, nextSnapshot);
    const banner = formatCatalogDiffBanner(diff);
    const result = {
      status: "updated",
      reason,
      source: nextSnapshot.source,
      unchanged: false,
      filesWritten: Boolean((writeResult == null ? void 0 : writeResult.piWritten) || (writeResult == null ? void 0 : writeResult.gooseWritten)),
      snapshot: nextSnapshot,
      diff,
      banner,
      writeResult,
      ...(writeResult == null ? void 0 : writeResult.error) ? { error: writeResult.error } : {}
    };
    emit(result);
    return result;
  }
  function sync(opts = {}) {
    if (inFlightPromise) {
      return inFlightPromise;
    }
    inFlightPromise = runSync(opts).finally(() => {
      inFlightPromise = null;
    });
    return inFlightPromise;
  }
  function startAutoRefresh() {
    stopAutoRefresh();
    void sync({ force: false, reason: "open" });
    pollTimer = setInterval(() => {
      void sync({ force: false, reason: "interval" });
    }, pollIntervalMs);
    return () => stopAutoRefresh();
  }
  function stopAutoRefresh() {
    if (pollTimer !== null) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }
  function notifyKeyChanged() {
    return sync({ force: true, reason: "key_change" });
  }
  function subscribe(listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }
  return {
    sync,
    startAutoRefresh,
    stopAutoRefresh,
    notifyKeyChanged,
    subscribe,
    isStale,
    getSnapshot: () => currentSnapshot,
    groupsWithModels: () => groupsWithModels(currentSnapshot),
    modelsByGroup: (id) => modelsByGroup(id, currentSnapshot),
    priceOf: (modelId, groupId) => priceOf(modelId, groupId, currentSnapshot)
  };
}
const MONTHS_PT_BR = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro"
];
const MONTHS_SHORT_PT_BR = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez"
];
function toFiniteNumber(val) {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && val.trim() !== "") {
    const n = Number(val);
    if (Number.isFinite(n)) return n;
  }
  return null;
}
function formatCurrencyPtBr(value) {
  const n = toFiniteNumber(value);
  if (n === null) return "—";
  const abs = Math.abs(n);
  const formatted = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(abs);
  return n < 0 ? `-US$ ${formatted}` : `US$ ${formatted}`;
}
function formatIntegerPtBr(value) {
  const n = toFiniteNumber(value);
  if (n === null) return "—";
  return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(Math.round(n));
}
function formatCompactTokensPtBr(value) {
  const n = toFiniteNumber(value);
  if (n === null) return "—";
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1e9) {
    return `${sign}${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(abs / 1e9)}B`;
  }
  if (abs >= 1e6) {
    return `${sign}${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(abs / 1e6)}M`;
  }
  if (abs >= 1e3) {
    return `${sign}${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(abs / 1e3)}k`;
  }
  return formatIntegerPtBr(n);
}
function formatLatencyPtBr(ms) {
  const n = toFiniteNumber(ms);
  if (n === null || n < 0) return "—";
  if (n >= 1e3) {
    return `${new Intl.NumberFormat("pt-BR", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1
    }).format(n / 1e3)} s`;
  }
  return `${Math.round(n)} ms`;
}
function formatPercentPtBr(pct, digits = 1) {
  const n = toFiniteNumber(pct);
  if (n === null) return "—";
  return `${new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(n)}%`;
}
function formatDayMonthLongPtBr(date) {
  const day = date.getUTCDate();
  const month = MONTHS_PT_BR[date.getUTCMonth()] ?? "";
  return `${day} de ${month}`;
}
function formatDateShortPtBr(dateKey) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateKey || "").trim());
  if (!m) return String(dateKey || "");
  const day = Number(m[3]);
  const monthIdx = Number(m[2]) - 1;
  const mon = MONTHS_SHORT_PT_BR[monthIdx] ?? m[2];
  return `${day} ${mon}`;
}
function toUtcDateKey(ms) {
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function addUtcDaysToDateKey(dateKey, deltaDays) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateKey);
  if (!m) return dateKey;
  const base = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return toUtcDateKey(base + deltaDays * 864e5);
}
function formatBlockErrorMessage(blockName, error) {
  const status = (error == null ? void 0 : error.http_status) ?? null;
  const msg = String((error == null ? void 0 : error.message) || "").trim();
  if (isMcpUnauthorizedError(status, msg) || msg === MCP_SESSION_EXPIRED_MESSAGE) {
    return MCP_SESSION_EXPIRED_MESSAGE;
  }
  if (status === 403) {
    return `Não foi possível carregar ${blockName}: sem permissão (HTTP 403).`;
  }
  if (typeof status === "number" && status > 0) {
    return `Não foi possível carregar ${blockName}: HTTP ${status}.`;
  }
  if (msg) {
    return `Não foi possível carregar ${blockName}: ${msg}.`;
  }
  return `Não foi possível carregar ${blockName}.`;
}
function normalizeTrendPoints(rawPoints, todayDateKey) {
  if (!Array.isArray(rawPoints) || rawPoints.length === 0) return [];
  const byDate = /* @__PURE__ */ new Map();
  for (const raw of rawPoints) {
    const key = String((raw == null ? void 0 : raw.date) || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
    if (key > todayDateKey) continue;
    const cost = Math.max(0, toFiniteNumber(raw.actual_cost) ?? toFiniteNumber(raw.cost) ?? 0);
    const tokens = Math.max(
      0,
      toFiniteNumber(raw.total_tokens) ?? (toFiniteNumber(raw.input_tokens) ?? 0) + (toFiniteNumber(raw.output_tokens) ?? 0)
    );
    const requests = Math.max(0, toFiniteNumber(raw.requests) ?? 0);
    const existing = byDate.get(key);
    if (existing) {
      existing.cost += cost;
      existing.tokens += tokens;
      existing.requests += requests;
    } else {
      byDate.set(key, {
        date: key,
        labelShort: formatDateShortPtBr(key),
        cost,
        tokens,
        requests,
        isPartialToday: key === todayDateKey
      });
    }
  }
  return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
}
function computeAverageDailySpend(points, todayDateKey, windowDays = 7) {
  const complete = points.filter((p) => !p.isPartialToday && p.date < todayDateKey).sort((a, b) => a.date.localeCompare(b.date));
  if (complete.length === 0) {
    return {
      avgDailyCost: null,
      avgDailyTokens: null,
      avgDailyRequests: null,
      completeDaysUsed: 0,
      hasHistory: false
    };
  }
  const slice = complete.slice(-Math.max(1, windowDays));
  const count = slice.length;
  const totalCost = slice.reduce((acc, p) => acc + p.cost, 0);
  const totalTokens = slice.reduce((acc, p) => acc + p.tokens, 0);
  const totalRequests = slice.reduce((acc, p) => acc + p.requests, 0);
  const avgDailyCost = totalCost / count;
  const avgDailyTokens = totalTokens / count;
  const avgDailyRequests = totalRequests / count;
  return {
    avgDailyCost,
    avgDailyTokens,
    avgDailyRequests,
    completeDaysUsed: count,
    hasHistory: avgDailyCost > 0
  };
}
function computeBalanceRunway(balanceUsd, avgDailyCost, nowMs = Date.now()) {
  if (balanceUsd === null || !Number.isFinite(balanceUsd)) {
    return {
      days: null,
      avgDailyCost,
      estimatedDateLabel: null,
      sentence: "Ainda sem histórico para estimar a duração do saldo",
      hasHistory: false
    };
  }
  if (avgDailyCost === null || !Number.isFinite(avgDailyCost) || avgDailyCost <= 0) {
    return {
      days: null,
      avgDailyCost: null,
      estimatedDateLabel: null,
      sentence: "Ainda sem histórico para estimar a duração do saldo",
      hasHistory: false
    };
  }
  const safeBalance = Math.max(0, balanceUsd);
  const rawDays = safeBalance / avgDailyCost;
  const days = Math.floor(rawDays);
  const avgFormatted = formatCurrencyPtBr(avgDailyCost);
  if (days <= 0) {
    return {
      days: 0,
      avgDailyCost,
      estimatedDateLabel: formatDayMonthLongPtBr(new Date(nowMs)),
      sentence: `No ritmo dos últimos 7 dias (${avgFormatted}/dia), o saldo deve se esgotar hoje.`,
      hasHistory: true
    };
  }
  const estimatedDate = new Date(nowMs + days * 864e5);
  const estimatedDateLabel = formatDayMonthLongPtBr(estimatedDate);
  const dayUnit = days === 1 ? "dia" : "dias";
  return {
    days,
    avgDailyCost,
    estimatedDateLabel,
    sentence: `No ritmo dos últimos 7 dias (${avgFormatted}/dia), dura cerca de ${formatIntegerPtBr(days)} ${dayUnit} — até ${estimatedDateLabel}.`,
    hasHistory: true
  };
}
const TWO_HOURS_MS = 2 * 60 * 60 * 1e3;
const FULL_DAY_MS = 24 * 60 * 60 * 1e3;
function computeTodayDeltaVsAverage(todayValue, avg7dValue, lowerIsBetter = true, nowInput = /* @__PURE__ */ new Date()) {
  const nowDate = nowInput instanceof Date ? nowInput : new Date(nowInput);
  if (!Number.isFinite(nowDate.getTime())) {
    return { pct: null, label: "", tone: "neutral" };
  }
  const elapsedMs = ((nowDate.getHours() * 60 + nowDate.getMinutes()) * 60 + nowDate.getSeconds()) * 1e3 + nowDate.getMilliseconds();
  if (elapsedMs < TWO_HOURS_MS) {
    return { pct: null, label: "", tone: "neutral" };
  }
  if (todayValue === null || avg7dValue === null || !Number.isFinite(todayValue) || !Number.isFinite(avg7dValue) || avg7dValue <= 0) {
    return { pct: null, label: "", tone: "neutral" };
  }
  const dayFraction = Math.min(1, elapsedMs / FULL_DAY_MS);
  const projectedAvg = avg7dValue * dayFraction;
  if (projectedAvg <= 0) {
    return { pct: null, label: "", tone: "neutral" };
  }
  const pct = (todayValue - projectedAvg) / projectedAvg * 100;
  const rounded = Math.round(pct);
  const sign = rounded > 0 ? "+" : rounded < 0 ? "−" : "";
  const label = `${sign}${Math.abs(rounded)}% contra o mesmo horário`;
  let tone = "neutral";
  if (lowerIsBetter) {
    tone = rounded <= 0 ? "ok" : "warn";
  } else {
    tone = rounded >= 0 ? "ok" : "warn";
  }
  return { pct, label, tone };
}
function aggregateMoneyDistribution(params) {
  var _a, _b, _c;
  const groupMap = /* @__PURE__ */ new Map();
  const ensureGroup = (id, name) => {
    const cleanName = String(name || id).trim() || id;
    const key = cleanName.toLowerCase();
    let entry = groupMap.get(key);
    if (!entry) {
      entry = { id, name: cleanName, costUsd: 0, requests: 0, tokens: 0 };
      groupMap.set(key, entry);
    }
    return entry;
  };
  if (Array.isArray(params.snapshotGroups) && params.snapshotGroups.length > 0) {
    for (const g of params.snapshotGroups) {
      const name = String(g.group_name || (g.group_id ? `Grupo #${g.group_id}` : "Sem grupo")).trim();
      const entry = ensureGroup(String(g.group_id ?? name), name);
      entry.costUsd += Math.max(0, toFiniteNumber(g.actual_cost) ?? toFiniteNumber(g.cost) ?? 0);
      entry.requests += Math.max(0, toFiniteNumber(g.requests) ?? 0);
      entry.tokens += Math.max(0, toFiniteNumber(g.total_tokens) ?? 0);
    }
  } else if (Array.isArray(params.apiKeys) && params.apiKeys.length > 0 && ((_a = params.apiKeysUsage) == null ? void 0 : _a.stats)) {
    for (const k of params.apiKeys) {
      const grpName = String(((_b = k.group) == null ? void 0 : _b.name) || (k.group_id ? `Grupo #${k.group_id}` : k.name || `Chave #${k.id}`));
      const entry = ensureGroup(String(k.group_id ?? k.id), grpName);
      const stat = params.apiKeysUsage.stats[String(k.id)];
      if (stat) {
        entry.costUsd += Math.max(0, toFiniteNumber(stat.total_actual_cost) ?? 0);
      }
    }
  }
  if (Array.isArray(params.catalogGroups)) {
    for (const cg of params.catalogGroups) {
      const cgName = String((cg == null ? void 0 : cg.name) || "").trim();
      if (cgName) {
        ensureGroup(String(cg.id ?? cg.provider_id ?? cgName), cgName);
      }
    }
  }
  if (Array.isArray(params.apiKeys)) {
    for (const k of params.apiKeys) {
      if ((_c = k.group) == null ? void 0 : _c.name) {
        ensureGroup(String(k.group_id ?? k.group.id ?? k.group.name), k.group.name);
      }
    }
  }
  if (Array.isArray(params.availableChannels)) {
    for (const ch of params.availableChannels) {
      const chName = String(ch.name || ch.platform || "").trim();
      if (chName) {
        ensureGroup(String(ch.id ?? chName), chName);
      }
    }
  }
  const groupRowsRaw = Array.from(groupMap.values()).sort((a, b) => {
    if (b.costUsd !== a.costUsd) return b.costUsd - a.costUsd;
    return a.name.localeCompare(b.name);
  });
  const totalGroupCostUsd = groupRowsRaw.reduce((acc, g) => acc + g.costUsd, 0);
  const groups = groupRowsRaw.map((g) => {
    const unused = g.costUsd <= 0 && g.requests <= 0;
    const sharePct = totalGroupCostUsd > 0 ? g.costUsd / totalGroupCostUsd * 100 : 0;
    return {
      id: g.id,
      name: g.name,
      costUsd: g.costUsd,
      requests: g.requests,
      tokens: g.tokens,
      sharePct,
      unused,
      subtitle: unused ? "sem uso" : g.requests > 0 ? `${formatIntegerPtBr(g.requests)} ${g.requests === 1 ? "requisição" : "requisições"}` : ""
    };
  });
  const modelMap = /* @__PURE__ */ new Map();
  if (Array.isArray(params.snapshotModels)) {
    for (const m of params.snapshotModels) {
      const name = String(m.model || "").trim();
      if (!name) continue;
      const key = name.toLowerCase();
      let entry = modelMap.get(key);
      if (!entry) {
        entry = { id: name, name, costUsd: 0, requests: 0, tokens: 0 };
        modelMap.set(key, entry);
      }
      entry.costUsd += Math.max(0, toFiniteNumber(m.actual_cost) ?? toFiniteNumber(m.cost) ?? 0);
      entry.requests += Math.max(0, toFiniteNumber(m.requests) ?? 0);
      entry.tokens += Math.max(0, toFiniteNumber(m.total_tokens) ?? 0);
    }
  }
  const modelRowsRaw = Array.from(modelMap.values()).sort((a, b) => {
    if (b.costUsd !== a.costUsd) return b.costUsd - a.costUsd;
    return a.name.localeCompare(b.name);
  });
  const totalModelCostUsd = modelRowsRaw.reduce((acc, m) => acc + m.costUsd, 0);
  const models = modelRowsRaw.map((m) => {
    const unused = m.costUsd <= 0 && m.requests <= 0;
    const sharePct = totalModelCostUsd > 0 ? m.costUsd / totalModelCostUsd * 100 : 0;
    return {
      id: m.id,
      name: m.name,
      costUsd: m.costUsd,
      requests: m.requests,
      tokens: m.tokens,
      sharePct,
      unused,
      subtitle: unused ? "sem uso" : m.requests > 0 ? `${formatIntegerPtBr(m.requests)} ${m.requests === 1 ? "requisição" : "requisições"}` : ""
    };
  });
  return {
    groups,
    models,
    totalGroupCostUsd,
    totalModelCostUsd
  };
}
function healthBandToTone(band, availabilityPct) {
  const b = String(band || "").toLowerCase();
  if (b === "critical" || b === "error") return "err";
  if (b === "warning" || b === "degraded") return "warn";
  if (b === "healthy" || b === "ok") return "ok";
  if (typeof availabilityPct === "number") {
    if (availabilityPct < 95) return "err";
    if (availabilityPct < 99) return "warn";
    return "ok";
  }
  return "ok";
}
function toneToLabelPt(tone) {
  if (tone === "err") return "Crítico";
  if (tone === "warn") return "Instável";
  return "Estável";
}
function findCauseForPlatform(platform, errors, errorRatePct, ttftP50Ms) {
  const platLower = platform.toLowerCase();
  if (Array.isArray(errors) && errors.length > 0) {
    for (const row of errors) {
      if (row.ignored) continue;
      const matchedDetail = (row.details || []).find(
        (d) => d.platform && d.platform.toLowerCase() === platLower
      );
      if (matchedDetail) {
        const statusPart = matchedDetail.status_code ? `HTTP ${matchedDetail.status_code}` : "";
        const catPart = row.category || "erro upstream";
        return statusPart ? `${catPart} (${statusPart})` : catPart;
      }
    }
    const topErr = errors.find((r) => !r.ignored);
    if (topErr && errorRatePct !== null && errorRatePct > 0) {
      return `${topErr.category} (${formatPercentPtBr(rateToPercent(topErr.rate), 1)})`;
    }
  }
  if (errorRatePct !== null && errorRatePct >= 1) {
    return `Taxa de erro elevada (${formatPercentPtBr(errorRatePct, 1)})`;
  }
  if (ttftP50Ms !== null && ttftP50Ms >= 2500) {
    return `Latência inicial alta (TTFT p50 ${formatLatencyPtBr(ttftP50Ms)})`;
  }
  return null;
}
function buildGroupHealthRows(bundle) {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n, _o, _p, _q, _r;
  if (!bundle) return [];
  const errors = ((_b = (_a = bundle.errors) == null ? void 0 : _a.data) == null ? void 0 : _b.items) || [];
  const matrixRows = ((_d = (_c = bundle.matrix) == null ? void 0 : _c.data) == null ? void 0 : _d.items) || [];
  const modelRows = ((_f = (_e = bundle.models) == null ? void 0 : _e.data) == null ? void 0 : _f.items) || [];
  const grouped = /* @__PURE__ */ new Map();
  const toneRank = { ok: 0, warn: 1, err: 2 };
  const ingest = (id, name, platform, reqCount, successRate, errorRate, ttftP50, healthOverall) => {
    const key = name.toLowerCase();
    const w = Math.max(1, reqCount || 1);
    const succPct = rateToPercent(successRate);
    const errPct = rateToPercent(errorRate);
    const tone = healthBandToTone(healthOverall, succPct);
    let entry = grouped.get(key);
    if (!entry) {
      entry = {
        id,
        name,
        platform,
        weightSum: 0,
        successWeighted: 0,
        errorWeighted: 0,
        ttftValues: [],
        worstTone: tone
      };
      grouped.set(key, entry);
    }
    entry.weightSum += w;
    if (succPct !== null) entry.successWeighted += succPct * w;
    if (errPct !== null) entry.errorWeighted += errPct * w;
    if (typeof ttftP50 === "number" && Number.isFinite(ttftP50)) entry.ttftValues.push(ttftP50);
    if (toneRank[tone] > toneRank[entry.worstTone]) entry.worstTone = tone;
  };
  if (matrixRows.length > 0) {
    for (const r of matrixRows) {
      const label = r.group_name || r.platform || "Grupo";
      ingest(
        String(r.group_id ?? r.platform ?? label),
        label,
        r.platform || label,
        ((_g = r.metrics) == null ? void 0 : _g.request_count) || 0,
        (_h = r.metrics) == null ? void 0 : _h.success_rate,
        (_i = r.metrics) == null ? void 0 : _i.error_rate,
        (_k = (_j = r.metrics) == null ? void 0 : _j.ttft) == null ? void 0 : _k.p50_ms,
        (_l = r.health) == null ? void 0 : _l.overall
      );
    }
  } else if (modelRows.length > 0) {
    for (const r of modelRows) {
      const label = r.platform || "Gateway";
      ingest(
        label,
        label,
        label,
        ((_m = r.metrics) == null ? void 0 : _m.request_count) || 0,
        (_n = r.metrics) == null ? void 0 : _n.success_rate,
        (_o = r.metrics) == null ? void 0 : _o.error_rate,
        (_q = (_p = r.metrics) == null ? void 0 : _p.ttft) == null ? void 0 : _q.p50_ms,
        (_r = r.health) == null ? void 0 : _r.overall
      );
    }
  }
  return Array.from(grouped.values()).map((g) => {
    const availabilityPct = g.weightSum > 0 ? g.successWeighted / g.weightSum : null;
    const errorRatePct = g.weightSum > 0 ? g.errorWeighted / g.weightSum : null;
    const ttftP50Ms = g.ttftValues.length > 0 ? g.ttftValues.reduce((a, b) => a + b, 0) / g.ttftValues.length : null;
    const cause = g.worstTone !== "ok" ? findCauseForPlatform(g.platform, errors, errorRatePct, ttftP50Ms) : null;
    return {
      id: g.id,
      name: g.name,
      tone: g.worstTone,
      statusLabel: toneToLabelPt(g.worstTone),
      availabilityPct,
      ttftP50Ms,
      errorRatePct,
      cause
    };
  }).sort((a, b) => {
    if (toneRank[b.tone] !== toneRank[a.tone]) return toneRank[b.tone] - toneRank[a.tone];
    return a.name.localeCompare(b.name);
  });
}
function wrapHostContextForChannelMonitor(ctx) {
  if (!ctx || typeof ctx !== "object") return ctx;
  const origHost = ctx.host;
  if (!origHost || typeof origHost.request !== "function") return ctx;
  return {
    ...ctx,
    host: {
      ...origHost,
      request: (opts) => origHost.request(opts)
    }
  };
}
function toBlockError(route, err) {
  const message = err instanceof Error ? err.message : String(err || "Erro inesperado");
  return {
    status: "error",
    data: null,
    fetched_at: null,
    source: "none",
    route,
    error: { http_status: null, message }
  };
}
function mapState(state, transform) {
  return {
    status: state.status,
    data: state.data ? transform(state.data) : null,
    fetched_at: state.fetched_at,
    source: state.source,
    route: state.route,
    error: state.error
  };
}
function mapLocalHealthSamplesToRows(samples) {
  return samples.map((s) => {
    const avail = s.availabilityPct;
    const tone = avail === null ? "ok" : avail < 95 ? "err" : avail < 99 ? "warn" : "ok";
    const errRatePct = avail !== null ? Math.max(0, Math.round((100 - avail) * 10) / 10) : null;
    return {
      id: s.id,
      name: s.label,
      tone,
      statusLabel: toneToLabelPt(tone),
      availabilityPct: avail,
      ttftP50Ms: s.p50Ms,
      errorRatePct: errRatePct,
      cause: tone !== "ok" && errRatePct !== null ? `Taxa de erro local de ${formatPercentPtBr(errRatePct, 1)}` : null
    };
  });
}
async function loadOverviewDataViaMcp(ctx, opts, nowMs, todayDateKey, startDate30d, token) {
  var _a, _b, _c, _d;
  const mcp = createNexusMindMcpClient(ctx, {
    mcpUrl: opts.mcpUrl,
    getToken: () => token,
    storage: opts.storage,
    now: () => nowMs,
    userAgent: "BuzzDesktop/3.0"
  });
  const [profileRes, dashboardRes, curveRes, groupsRes, keysRes, logsRes, localHealthRes] = await Promise.all([
    mcp.getProfile().catch((e) => toBlockError("mcp:user_get_profile", e)),
    mcp.getDashboard().catch((e) => toBlockError("mcp:user_get_dashboard", e)),
    mcp.fetchDailyUsageCurve({
      start_date: startDate30d,
      end_date: todayDateKey,
      todayDateKey
    }).catch((e) => toBlockError("mcp:user_get_usage_stats", e)),
    mcp.listGroups().catch((e) => toBlockError("mcp:user_list_groups", e)),
    mcp.listApiKeys({ page: 1, page_size: 100 }).catch((e) => toBlockError("mcp:user_list_api_keys", e)),
    mcp.fetchPaginatedUsageLogs({
      start_date: startDate30d,
      end_date: todayDateKey,
      maxPages: opts.usageMaxPages ?? 5,
      pageSize: 100
    }).catch((e) => toBlockError("mcp:user_list_usage", e)),
    loadLocalGroupHealth(ctx, { now: () => nowMs }).catch(
      (e) => toBlockError("local:router-telemetry", e)
    )
  ]);
  const profBalance = toFiniteNumber((_a = profileRes.data) == null ? void 0 : _a.balance);
  const balanceBlock = profBalance !== null && profileRes.data ? mapState(profileRes, (u) => {
    var _a2;
    return {
      balanceUsd: profBalance,
      username: u.username ?? null,
      email: u.email ?? null,
      activeApiKeys: toFiniteNumber(((_a2 = dashboardRes.data) == null ? void 0 : _a2.active_api_keys) ?? u.active_api_keys)
    };
  }) : profileRes.status === "error" ? {
    status: "error",
    data: null,
    fetched_at: profileRes.fetched_at,
    source: profileRes.source,
    route: profileRes.route,
    error: profileRes.error
  } : {
    status: "empty",
    data: { balanceUsd: null, username: null, email: null, activeApiKeys: null },
    fetched_at: profileRes.fetched_at,
    source: profileRes.source,
    route: "mcp:user_get_profile"
  };
  const normalizedTrend = normalizeTrendPoints((_b = curveRes.data) == null ? void 0 : _b.trend, todayDateKey);
  const average7d = computeAverageDailySpend(normalizedTrend, todayDateKey, 7);
  const runway = computeBalanceRunway(((_c = balanceBlock.data) == null ? void 0 : _c.balanceUsd) ?? null, average7d.avgDailyCost, nowMs);
  const trendBlock = curveRes.status === "error" && normalizedTrend.length === 0 ? {
    status: "error",
    data: null,
    fetched_at: curveRes.fetched_at,
    source: curveRes.source,
    route: curveRes.route,
    error: curveRes.error
  } : {
    status: normalizedTrend.length === 0 && curveRes.status === "live" ? "empty" : curveRes.status,
    data: { points: normalizedTrend, average7d, runway },
    fetched_at: curveRes.fetched_at,
    source: curveRes.source,
    route: curveRes.route,
    error: curveRes.error
  };
  const todayPoint = normalizedTrend.find((p) => p.isPartialToday) ?? null;
  const todayBlock = dashboardRes.status === "error" && !todayPoint ? {
    status: "error",
    data: null,
    fetched_at: dashboardRes.fetched_at,
    source: dashboardRes.source,
    route: dashboardRes.route,
    error: dashboardRes.error
  } : (() => {
    const s = dashboardRes.data;
    const costUsd = toFiniteNumber(s == null ? void 0 : s.today_actual_cost) ?? toFiniteNumber(s == null ? void 0 : s.today_cost) ?? (todayPoint ? todayPoint.cost : null);
    const tokens = toFiniteNumber(s == null ? void 0 : s.today_tokens) ?? (todayPoint ? todayPoint.tokens : null);
    const requests = toFiniteNumber(s == null ? void 0 : s.today_requests) ?? (todayPoint ? todayPoint.requests : null);
    const ttftMs = toFiniteNumber(s == null ? void 0 : s.average_duration_ms);
    return {
      status: dashboardRes.status === "error" ? "stale" : dashboardRes.status,
      data: {
        costUsd,
        tokens,
        requests,
        ttftMs,
        costDelta: computeTodayDeltaVsAverage(costUsd, average7d.avgDailyCost, true, nowMs),
        tokensDelta: computeTodayDeltaVsAverage(tokens, average7d.avgDailyTokens, true, nowMs),
        requestsDelta: computeTodayDeltaVsAverage(requests, average7d.avgDailyRequests, true, nowMs)
      },
      fetched_at: dashboardRes.fetched_at ?? trendBlock.fetched_at,
      source: dashboardRes.source,
      route: dashboardRes.route,
      error: dashboardRes.error
    };
  })();
  const catalogGroups = groupsWithModels(opts.catalogSnapshot ?? getActiveCatalogSnapshot());
  const groupNameById = {};
  const availableChannels = [];
  for (const cg of catalogGroups) {
    if (typeof cg.id === "number" && cg.name) groupNameById[cg.id] = cg.name;
  }
  for (const g of Array.isArray(groupsRes.data) ? groupsRes.data : []) {
    if (g && typeof g.id === "number" && g.name && !groupNameById[g.id]) groupNameById[g.id] = String(g.name);
    if (g && (g.name || g.platform)) {
      availableChannels.push({
        name: String(g.name || g.platform),
        description: String(g.description || ""),
        platforms: []
      });
    }
  }
  const apiKeysList = Array.isArray((_d = keysRes.data) == null ? void 0 : _d.items) ? keysRes.data.items : [];
  const logsData = logsRes.data;
  const snapshotGroups = ((logsData == null ? void 0 : logsData.byGroup) || []).map((g) => ({
    group_id: g.group_id ?? 0,
    group_name: g.group_id && groupNameById[g.group_id] || g.group_name,
    requests: g.requests,
    total_tokens: g.total_tokens,
    cost: g.cost,
    actual_cost: g.actual_cost
  }));
  const snapshotModels = (logsData == null ? void 0 : logsData.byModel) || [];
  const moneyDistribution = {
    ...aggregateMoneyDistribution({
      snapshotGroups,
      snapshotModels,
      apiKeys: apiKeysList,
      availableChannels,
      catalogGroups
    }),
    sampleNotice: (logsData == null ? void 0 : logsData.notice) ?? null
  };
  const moneyHasData = moneyDistribution.groups.length > 0 || moneyDistribution.models.length > 0;
  const moneyBlock = logsRes.status === "error" && !moneyHasData ? {
    status: "error",
    data: null,
    fetched_at: logsRes.fetched_at,
    source: logsRes.source,
    route: logsRes.route,
    error: logsRes.error
  } : {
    status: !moneyHasData ? "empty" : logsRes.status === "error" ? "stale" : logsRes.status,
    data: moneyDistribution,
    fetched_at: logsRes.fetched_at ?? groupsRes.fetched_at,
    source: logsRes.source !== "none" ? logsRes.source : groupsRes.source,
    route: "mcp:user_list_usage",
    error: logsRes.error
  };
  const localSamples = Array.isArray(localHealthRes.data) ? localHealthRes.data : [];
  const healthRows = mapLocalHealthSamplesToRows(localSamples);
  const healthBlock = {
    status: healthRows.length > 0 ? "live" : "empty",
    data: healthRows,
    fetched_at: localHealthRes.fetched_at,
    source: healthRows.length > 0 ? "mcp" : "none",
    route: "local:router-telemetry"
  };
  let agentsBlock;
  if (logsRes.status === "error" && !logsData) {
    agentsBlock = {
      status: "error",
      data: null,
      fetched_at: logsRes.fetched_at,
      source: logsRes.source,
      route: logsRes.route,
      error: logsRes.error
    };
  } else {
    const report = (logsData == null ? void 0 : logsData.byAgent) ?? aggregateUsageByAgent([]);
    const hasAttributedAgents = report.totals.attributed_requests > 0;
    agentsBlock = {
      status: hasAttributedAgents ? logsRes.status === "stale" ? "stale" : "live" : "empty",
      data: {
        report,
        hasAttributedAgents,
        sampleNotice: (logsData == null ? void 0 : logsData.notice) ?? null
      },
      fetched_at: logsRes.fetched_at,
      source: logsRes.source,
      route: "mcp:user_list_usage",
      error: logsRes.error
    };
  }
  return {
    generatedAt: new Date(nowMs).toISOString(),
    todayDateKey,
    balance: balanceBlock,
    trend: trendBlock,
    today: todayBlock,
    money: moneyBlock,
    health: healthBlock,
    agents: agentsBlock
  };
}
async function loadOverviewData(ctx, opts) {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n;
  const nowMs = opts.nowMs ?? Date.now();
  const todayDateKey = toUtcDateKey(nowMs);
  const startDate30d = addUtcDaysToDateKey(todayDateKey, -29);
  const token = String(opts.token || "").trim();
  if (!opts.client && shouldUseMcp(token, opts.preferMcp)) {
    return loadOverviewDataViaMcp(ctx, opts, nowMs, todayDateKey, startDate30d, token);
  }
  const client = opts.client ?? createNexusMindApiClient(ctx, {
    getToken: () => token,
    baseUrl: opts.baseUrl,
    storage: opts.storage,
    now: () => new Date(nowMs),
    userAgent: "BuzzDesktop/3.0"
  });
  const safeChannelCtx = wrapHostContextForChannelMonitor(ctx);
  const fetchMonitor = opts.channelMonitorFetcher ?? fetchChannelMonitorBundle;
  const [
    profileRes,
    walletRes,
    statsRes,
    snapshotRes,
    keysRes,
    channelsRes,
    usageRes,
    monitorRes
  ] = await Promise.all([
    client.getUserProfile().catch((e) => toBlockError("/user/profile", e)),
    client.getWalletBalance().catch((e) => toBlockError("/wallet/balance", e)),
    client.getDashboardStats().catch((e) => toBlockError("/usage/dashboard/stats", e)),
    client.getDashboardSnapshotV2({
      start_date: startDate30d,
      end_date: todayDateKey,
      granularity: "day",
      include_trend: true,
      include_model_stats: true,
      include_group_stats: true
    }).catch((e) => toBlockError("/usage/dashboard/snapshot-v2", e)),
    client.listApiKeys({ page: 1, page_size: 100 }).catch((e) => toBlockError("/keys", e)),
    client.listAvailableChannels().catch((e) => toBlockError("/groups/available", e)),
    client.listUsage({
      start_date: startDate30d,
      end_date: todayDateKey,
      page: 1,
      page_size: 200
    }).catch((e) => toBlockError("/usage", e)),
    fetchMonitor(safeChannelCtx, token, { range: "24h" }, "platform_group_model").catch(
      (e) => ({ __error: e })
    )
  ]);
  let trendFallbackRes = null;
  if (snapshotRes.status === "error" || !snapshotRes.data || !Array.isArray(snapshotRes.data.trend)) {
    trendFallbackRes = await client.getDashboardTrend({
      start_date: startDate30d,
      end_date: todayDateKey,
      granularity: "day"
    }).catch(() => null);
  }
  const apiKeysList = Array.isArray((_a = keysRes.data) == null ? void 0 : _a.items) ? keysRes.data.items : [];
  let apiKeysUsageData = null;
  if ((!((_b = snapshotRes.data) == null ? void 0 : _b.groups) || snapshotRes.data.groups.length === 0) && apiKeysList.length > 0) {
    const ids = apiKeysList.map((k) => k.id).filter((id) => typeof id === "number" && id > 0).slice(0, 100);
    if (ids.length > 0) {
      const usageBatch = await client.getApiKeysUsage(ids).catch(() => null);
      if (usageBatch == null ? void 0 : usageBatch.data) apiKeysUsageData = usageBatch.data;
    }
  }
  let balanceBlock;
  const profBalance = toFiniteNumber((_c = profileRes.data) == null ? void 0 : _c.balance);
  const walletBalance = toFiniteNumber((_d = walletRes.data) == null ? void 0 : _d.balance_usd);
  if (profBalance !== null && profileRes.data) {
    balanceBlock = mapState(profileRes, (u) => ({
      balanceUsd: profBalance,
      username: u.username ?? null,
      email: u.email ?? null,
      activeApiKeys: toFiniteNumber(u.active_api_keys)
    }));
  } else if (walletBalance !== null && walletRes.data) {
    balanceBlock = mapState(walletRes, () => {
      var _a2, _b2, _c2;
      return {
        balanceUsd: walletBalance,
        username: ((_a2 = profileRes.data) == null ? void 0 : _a2.username) ?? null,
        email: ((_b2 = profileRes.data) == null ? void 0 : _b2.email) ?? null,
        activeApiKeys: toFiniteNumber((_c2 = profileRes.data) == null ? void 0 : _c2.active_api_keys)
      };
    });
  } else if (profileRes.status === "error") {
    balanceBlock = {
      status: "error",
      data: null,
      fetched_at: profileRes.fetched_at,
      source: profileRes.source,
      route: profileRes.route,
      error: profileRes.error
    };
  } else if (walletRes.status === "error") {
    balanceBlock = {
      status: "error",
      data: null,
      fetched_at: walletRes.fetched_at,
      source: walletRes.source,
      route: walletRes.route,
      error: walletRes.error
    };
  } else {
    balanceBlock = {
      status: "empty",
      data: { balanceUsd: null, username: null, email: null, activeApiKeys: null },
      fetched_at: profileRes.fetched_at ?? walletRes.fetched_at,
      source: profileRes.source,
      route: "/user/profile"
    };
  }
  const rawTrend = ((_e = snapshotRes.data) == null ? void 0 : _e.trend) && snapshotRes.data.trend.length > 0 ? snapshotRes.data.trend : ((_f = trendFallbackRes == null ? void 0 : trendFallbackRes.data) == null ? void 0 : _f.trend) ?? null;
  const trendSourceState = ((_g = snapshotRes.data) == null ? void 0 : _g.trend) && snapshotRes.data.trend.length > 0 ? snapshotRes : trendFallbackRes ?? snapshotRes;
  const normalizedTrend = normalizeTrendPoints(rawTrend, todayDateKey);
  const average7d = computeAverageDailySpend(normalizedTrend, todayDateKey, 7);
  const runway = computeBalanceRunway(
    ((_h = balanceBlock.data) == null ? void 0 : _h.balanceUsd) ?? null,
    average7d.avgDailyCost,
    nowMs
  );
  const trendBlock = trendSourceState.status === "error" && normalizedTrend.length === 0 ? {
    status: "error",
    data: null,
    fetched_at: trendSourceState.fetched_at,
    source: trendSourceState.source,
    route: trendSourceState.route,
    error: trendSourceState.error
  } : {
    status: normalizedTrend.length === 0 && trendSourceState.status === "live" ? "empty" : trendSourceState.status,
    data: { points: normalizedTrend, average7d, runway },
    fetched_at: trendSourceState.fetched_at,
    source: trendSourceState.source,
    route: trendSourceState.route,
    error: trendSourceState.error
  };
  const todayPoint = normalizedTrend.find((p) => p.isPartialToday) ?? null;
  const todayBlock = statsRes.status === "error" && !todayPoint ? {
    status: "error",
    data: null,
    fetched_at: statsRes.fetched_at,
    source: statsRes.source,
    route: statsRes.route,
    error: statsRes.error
  } : (() => {
    var _a2, _b2, _c2, _d2;
    const s = statsRes.data;
    const costUsd = toFiniteNumber(s == null ? void 0 : s.today_actual_cost) ?? toFiniteNumber(s == null ? void 0 : s.today_cost) ?? (todayPoint ? todayPoint.cost : null);
    const tokens = toFiniteNumber(s == null ? void 0 : s.today_tokens) ?? (todayPoint ? todayPoint.tokens : null);
    const requests = toFiniteNumber(s == null ? void 0 : s.today_requests) ?? (todayPoint ? todayPoint.requests : null);
    const monitorTtft = monitorRes && !monitorRes.__error ? toFiniteNumber((_d2 = (_c2 = (_b2 = (_a2 = monitorRes.snapshot) == null ? void 0 : _a2.data) == null ? void 0 : _b2.metrics) == null ? void 0 : _c2.ttft) == null ? void 0 : _d2.p50_ms) : null;
    const ttftMs = monitorTtft ?? toFiniteNumber(s == null ? void 0 : s.average_duration_ms);
    return {
      status: statsRes.status === "error" ? "stale" : statsRes.status,
      data: {
        costUsd,
        tokens,
        requests,
        ttftMs,
        costDelta: computeTodayDeltaVsAverage(costUsd, average7d.avgDailyCost, true, nowMs),
        tokensDelta: computeTodayDeltaVsAverage(tokens, average7d.avgDailyTokens, true, nowMs),
        requestsDelta: computeTodayDeltaVsAverage(requests, average7d.avgDailyRequests, true, nowMs)
      },
      fetched_at: statsRes.fetched_at ?? trendBlock.fetched_at,
      source: statsRes.source,
      route: statsRes.route,
      error: statsRes.error
    };
  })();
  const moneyDistribution = aggregateMoneyDistribution({
    snapshotGroups: (_i = snapshotRes.data) == null ? void 0 : _i.groups,
    snapshotModels: (_j = snapshotRes.data) == null ? void 0 : _j.models,
    apiKeys: apiKeysList,
    apiKeysUsage: apiKeysUsageData,
    availableChannels: channelsRes.data ?? void 0
  });
  const moneyHasData = moneyDistribution.groups.length > 0 || moneyDistribution.models.length > 0;
  const moneyBlock = snapshotRes.status === "error" && !moneyHasData ? {
    status: "error",
    data: null,
    fetched_at: snapshotRes.fetched_at,
    source: snapshotRes.source,
    route: snapshotRes.route,
    error: snapshotRes.error
  } : {
    status: !moneyHasData ? "empty" : snapshotRes.status,
    data: moneyDistribution,
    fetched_at: snapshotRes.fetched_at ?? keysRes.fetched_at,
    source: snapshotRes.source,
    route: snapshotRes.route,
    error: snapshotRes.error
  };
  let healthBlock;
  if (monitorRes && monitorRes.__error) {
    healthBlock = toBlockError(
      "/channel-monitor-v2/matrix",
      monitorRes.__error
    );
  } else {
    const bundle = monitorRes;
    const rows = buildGroupHealthRows(bundle);
    const primary = ((_k = bundle.matrix) == null ? void 0 : _k.status) !== "empty" ? bundle.matrix : bundle.models;
    const healthRoute = ((_l = bundle.matrix) == null ? void 0 : _l.status) !== "empty" ? "/channel-monitor-v2/matrix" : "/channel-monitor-v2/models";
    if (rows.length === 0 && (primary == null ? void 0 : primary.status) === "error") {
      healthBlock = {
        status: "error",
        data: null,
        fetched_at: primary.fetched_at,
        source: "none",
        route: healthRoute,
        error: {
          http_status: primary.http_status ?? null,
          message: primary.error || "Falha ao carregar saúde dos grupos"
        }
      };
    } else {
      healthBlock = {
        status: rows.length === 0 ? "empty" : (primary == null ? void 0 : primary.status) === "stale" ? "stale" : "live",
        data: rows,
        fetched_at: (primary == null ? void 0 : primary.fetched_at) ?? ((_m = bundle.snapshot) == null ? void 0 : _m.fetched_at) ?? null,
        source: (primary == null ? void 0 : primary.status) === "stale" ? "cache" : "channel-monitor-v2",
        route: healthRoute,
        error: (primary == null ? void 0 : primary.error) ? { http_status: primary.http_status ?? null, message: primary.error } : void 0
      };
    }
  }
  let agentsBlock;
  if (usageRes.status === "error" && !usageRes.data) {
    agentsBlock = {
      status: "error",
      data: null,
      fetched_at: usageRes.fetched_at,
      source: usageRes.source,
      route: usageRes.route,
      error: usageRes.error
    };
  } else {
    const items = Array.isArray((_n = usageRes.data) == null ? void 0 : _n.items) ? usageRes.data.items : [];
    const report = aggregateUsageByAgent(items);
    const hasAttributedAgents = report.totals.attributed_requests > 0;
    agentsBlock = {
      status: hasAttributedAgents ? usageRes.status === "stale" ? "stale" : "live" : "empty",
      data: {
        report,
        hasAttributedAgents
      },
      fetched_at: usageRes.fetched_at,
      source: usageRes.source,
      route: usageRes.route,
      error: usageRes.error
    };
  }
  return {
    generatedAt: new Date(nowMs).toISOString(),
    todayDateKey,
    balance: balanceBlock,
    trend: trendBlock,
    today: todayBlock,
    money: moneyBlock,
    health: healthBlock,
    agents: agentsBlock
  };
}
const OVERVIEW_SEMANTIC_COLORS = Object.freeze({
  dark: { ok: "#4cc38a", warn: "#e0a43a", err: "#e5484d" },
  light: { ok: "#1f9d63", warn: "#b7791f", err: "#d13438" }
});
const OVERVIEW_TAB_CSS = `
[data-overview-tab] {
  --ov-ok: var(--green-11, ${OVERVIEW_SEMANTIC_COLORS.dark.ok});
  --ov-warn: var(--amber-11, ${OVERVIEW_SEMANTIC_COLORS.dark.warn});
  --ov-err: var(--red-11, ${OVERVIEW_SEMANTIC_COLORS.dark.err});
  --ov-bg-panel: var(--bg-panel, var(--surface-panel, Canvas));
  --ov-surface-inset: var(--surface-inset, var(--bg-app, Canvas));
  --ov-border: var(--border-primary, var(--border-standard, currentColor));
  --ov-border-strong: var(--border-prominent, var(--border-control, currentColor));
  --ov-fg: var(--text-primary, CanvasText);
  --ov-fg-sec: var(--text-secondary, CanvasText);
  --ov-fg-ter: var(--text-tertiary, GrayText);
  --ov-accent: var(--affordance-accent-prominent, var(--accent-9, AccentColor));
  --ov-accent-soft: var(--accent-3, color-mix(in srgb, var(--ov-accent) 14%, transparent));
  --ov-accent-border: var(--accent-7, color-mix(in srgb, var(--ov-accent) 42%, transparent));
  --ov-on-accent: var(--text-on-accent, Canvas);
  --ov-subtle: var(--affordance-subtle, color-mix(in srgb, currentColor 6%, transparent));
  --ov-selected: var(--affordance-selected, color-mix(in srgb, currentColor 12%, transparent));

  display: flex;
  flex-direction: column;
  gap: 14px;
  font-family: inherit;
  color: var(--ov-fg);
  min-width: 0;
}

@media (prefers-color-scheme: light) {
  [data-overview-tab]:not([data-theme="dark"]) {
    --ov-ok: var(--green-11, ${OVERVIEW_SEMANTIC_COLORS.light.ok});
    --ov-warn: var(--amber-11, ${OVERVIEW_SEMANTIC_COLORS.light.warn});
    --ov-err: var(--red-11, ${OVERVIEW_SEMANTIC_COLORS.light.err});
  }
}

[data-theme="light"] [data-overview-tab],
[data-overview-tab][data-theme="light"] {
  --ov-ok: var(--green-11, ${OVERVIEW_SEMANTIC_COLORS.light.ok});
  --ov-warn: var(--amber-11, ${OVERVIEW_SEMANTIC_COLORS.light.warn});
  --ov-err: var(--red-11, ${OVERVIEW_SEMANTIC_COLORS.light.err});
}

[data-overview-tab] * {
  box-sizing: border-box;
}

[data-overview-tab] button {
  font-family: inherit;
}

.ov-num {
  font-variant-numeric: tabular-nums;
}

.ov-card {
  background: var(--ov-bg-panel);
  border: 1px solid var(--ov-border);
  border-radius: 16px;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.ov-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.ov-section-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--ov-fg);
  letter-spacing: -0.01em;
}

.ov-meta-line {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--ov-fg-ter);
  font-variant-numeric: tabular-nums;
}

.ov-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  flex-shrink: 0;
  display: inline-block;
}

.ov-dot[data-tone="ok"] { background: var(--ov-ok); }
.ov-dot[data-tone="warn"] { background: var(--ov-warn); }
.ov-dot[data-tone="err"] { background: var(--ov-err); }
.ov-dot[data-tone="neutral"] { background: var(--ov-fg-ter); }

/* ── Hero de autonomia ────────────────────────────────────────────────────── */
.ov-hero-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}

.ov-hero-balance-wrap {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.ov-hero-kicker {
  font-size: 12.5px;
  color: var(--ov-fg-sec);
  font-weight: 500;
}

.ov-hero-balance {
  font-size: 32px;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.1;
  color: var(--ov-fg);
  font-variant-numeric: tabular-nums;
}

.ov-hero-sentence {
  margin: 4px 0 0;
  font-size: 13.5px;
  line-height: 1.45;
  color: var(--ov-fg-sec);
}

.ov-controls-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.ov-seg {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 10px;
  background: var(--ov-surface-inset);
  border: 1px solid var(--ov-border);
}

.ov-seg-btn {
  border: none;
  background: transparent;
  color: var(--ov-fg-ter);
  font-size: 12px;
  font-weight: 500;
  padding: 4px 10px;
  border-radius: 7px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, color 0.12s ease;
}

.ov-seg-btn:hover {
  color: var(--ov-fg);
}

.ov-seg-btn[data-active="true"] {
  background: var(--ov-selected);
  color: var(--ov-fg);
  font-weight: 600;
}

.ov-refresh-btn {
  border: 1px solid var(--ov-border);
  background: var(--ov-subtle);
  color: var(--ov-fg-sec);
  font-size: 12px;
  font-weight: 500;
  padding: 5px 10px;
  border-radius: 9px;
  cursor: pointer;
}

.ov-refresh-btn:hover:not(:disabled) {
  border-color: var(--ov-border-strong);
  color: var(--ov-fg);
}

.ov-refresh-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* ── Gráfico SVG de área ──────────────────────────────────────────────────── */
.ov-chart-wrap {
  position: relative;
  width: 100%;
  min-width: 0;
}

.ov-chart-svg {
  width: 100%;
  height: auto;
  display: block;
  overflow: visible;
}

.ov-chart-axis {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: var(--ov-fg-ter);
  margin-top: 4px;
  font-variant-numeric: tabular-nums;
}

.ov-chart-tooltip {
  position: absolute;
  top: 6px;
  right: 8px;
  background: var(--ov-surface-inset);
  border: 1px solid var(--ov-border-strong);
  border-radius: 10px;
  padding: 7px 10px;
  font-size: 11.5px;
  color: var(--ov-fg);
  pointer-events: none;
  display: flex;
  flex-direction: column;
  gap: 2px;
  z-index: 2;
  font-variant-numeric: tabular-nums;
}

.ov-hero-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--ov-border);
}

/* ── Faixa "Hoje" (1 faixa horizontal com divisórias, não 4 cards) ────────── */
.ov-today-wrap {
  background: var(--ov-bg-panel);
  border: 1px solid var(--ov-border);
  border-radius: 16px;
  overflow: hidden;
  min-width: 0;
}

.ov-today-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 18px 10px;
  border-bottom: 1px solid var(--ov-border);
  gap: 8px;
  flex-wrap: wrap;
}

.ov-today {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.ov-today-cell {
  padding: 14px 18px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  border-right: 1px solid var(--ov-border);
}

.ov-today-cell:last-child {
  border-right: none;
}

.ov-today-label {
  font-size: 12px;
  color: var(--ov-fg-ter);
  font-weight: 500;
}

.ov-today-val {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--ov-fg);
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}

.ov-today-delta {
  font-size: 11.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.ov-today-delta[data-tone="ok"] { color: var(--ov-ok); }
.ov-today-delta[data-tone="warn"] { color: var(--ov-warn); }
.ov-today-delta[data-tone="neutral"] { color: var(--ov-fg-ter); }

/* ── Grid 2 colunas (Dinheiro + Saúde) ────────────────────────────────────── */
.ov-grid2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  min-width: 0;
}

/* ── Barras horizontais ("Para onde vai o dinheiro") ──────────────────────── */
.ov-bars {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ov-bar-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.ov-bar-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  font-size: 12.5px;
  min-width: 0;
}

.ov-bar-name {
  color: var(--ov-fg);
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ov-bar-name[data-unused="true"] {
  color: var(--ov-fg-ter);
}

.ov-bar-right {
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}

.ov-bar-cost {
  font-weight: 600;
  color: var(--ov-fg);
}

.ov-bar-sub {
  font-size: 11.5px;
  color: var(--ov-fg-ter);
}

.ov-bar-track {
  height: 6px;
  border-radius: 999px;
  background: var(--ov-surface-inset);
  overflow: hidden;
}

.ov-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--ov-accent);
  transition: width 0.2s ease;
}

/* ── Saúde dos grupos ─────────────────────────────────────────────────────── */
.ov-health-list {
  display: flex;
  flex-direction: column;
}

.ov-health-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 0;
  border-bottom: 1px solid var(--ov-border);
}

.ov-health-row:first-child { padding-top: 2px; }
.ov-health-row:last-child { border-bottom: none; padding-bottom: 2px; }

.ov-health-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.ov-health-name-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.ov-health-name {
  font-size: 13px;
  font-weight: 500;
  color: var(--ov-fg);
}

.ov-health-metrics {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  color: var(--ov-fg-sec);
  font-variant-numeric: tabular-nums;
}

.ov-health-cause {
  font-size: 11.5px;
  padding-left: 15px;
  color: var(--ov-warn);
}

.ov-health-cause[data-tone="err"] {
  color: var(--ov-err);
}

/* ── Gasto por agente ─────────────────────────────────────────────────────── */
.ov-root {
  padding-bottom: 36px;
  overflow: visible;
}

.ov-card {
  overflow: visible;
}

.ov-meta-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.ov-empty-agents {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  padding: 14px 16px;
  border-radius: 12px;
  background: var(--ov-surface-inset);
}

.ov-empty-agents p {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--ov-fg-sec);
  max-width: 62ch;
}

.ov-empty-agents p strong {
  color: var(--ov-fg);
  font-weight: 600;
}

.ov-empty-agents-cta {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.ov-btn-disabled {
  border: 1px solid var(--ov-border);
  background: var(--ov-subtle);
  color: var(--ov-fg-ter);
  font-size: 12.5px;
  font-weight: 500;
  padding: 7px 14px;
  border-radius: 9px;
  cursor: not-allowed;
  opacity: 0.65;
}

.ov-hint {
  font-size: 11.5px;
  color: var(--ov-fg-ter);
}

/* ── Erros isolados por bloco e Skeleton ──────────────────────────────────── */
.ov-block-error {
  padding: 11px 13px;
  border-radius: 10px;
  background: var(--ov-surface-inset);
  border: 1px solid var(--ov-err);
  color: var(--ov-err);
  font-size: 12px;
  line-height: 1.45;
}

.ov-stale-note {
  font-size: 11.5px;
  color: var(--ov-warn);
}

@keyframes ov-pulse {
  0% { opacity: 0.45; }
  50% { opacity: 0.85; }
  100% { opacity: 0.45; }
}

.ov-skel {
  display: block;
  background: var(--ov-subtle);
  border-radius: 8px;
  animation: ov-pulse 1.3s ease-in-out infinite;
}

/* ── Responsividade (420px / <= 760px) ────────────────────────────────────── */
@media (max-width: 760px) {
  .ov-grid2 {
    grid-template-columns: 1fr;
  }
  .ov-today {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .ov-today-cell {
    border-right: none;
    border-bottom: 1px solid var(--ov-border);
  }
  .ov-today-cell:nth-child(odd) {
    border-right: 1px solid var(--ov-border);
  }
  .ov-today-cell:nth-last-child(-n+2) {
    border-bottom: none;
  }
  .ov-card {
    padding: 14px 14px;
  }
  .ov-hero-balance {
    font-size: 27px;
  }
}
`;
function renderRelativeAgeNode(React, hostUI, fetchedAt, nowMs) {
  const h = React.createElement;
  const ts = toEpochMs(fetchedAt);
  const HostRel = hostUI == null ? void 0 : hostUI.RelativeTime;
  if (typeof HostRel === "function" && ts !== null) {
    return h(HostRel, { timestamp: ts });
  }
  return formatRelativeAge(fetchedAt, nowMs);
}
function getMetricValue(point, metric) {
  if (metric === "tokens") return point.tokens;
  if (metric === "requests") return point.requests;
  return point.cost;
}
function formatMetricValue(value, metric) {
  if (metric === "tokens") return formatCompactTokensPtBr(value);
  if (metric === "requests") return formatIntegerPtBr(value);
  return formatCurrencyPtBr(value);
}
function getAverageForMetric(snapshot, metric) {
  var _a;
  const avg = (_a = snapshot == null ? void 0 : snapshot.trend.data) == null ? void 0 : _a.average7d;
  if (!avg) return null;
  if (metric === "tokens") return avg.avgDailyTokens;
  if (metric === "requests") return avg.avgDailyRequests;
  return avg.avgDailyCost;
}
function createOverviewTabComponent(ctx) {
  const React = ctx.react;
  const h = React.createElement;
  const hostUI = resolveHostUI(ctx);
  function BlockMeta(props) {
    var _a, _b;
    const status = ((_a = props.block) == null ? void 0 : _a.status) ?? "empty";
    const tone = status === "live" ? "ok" : status === "stale" ? "warn" : status === "error" ? "err" : "neutral";
    const stateText = status === "live" ? "Ao vivo" : status === "stale" ? "Em cache" : status === "error" ? "Erro" : "Sem leitura";
    return h(
      "span",
      { className: "ov-meta-line", "data-block-status": status, title: props.sourceLabel },
      h(
        "span",
        { className: "ov-meta-status" },
        h("span", { className: "ov-dot", "data-tone": tone, "aria-hidden": "true" }),
        h("span", null, stateText)
      ),
      ((_b = props.block) == null ? void 0 : _b.fetched_at) && h("span", { className: "ov-num" }, renderRelativeAgeNode(React, hostUI, props.block.fetched_at, props.nowMs))
    );
  }
  const SharedTrendAreaChart = createTrendAreaChartComponent(React);
  function SpendAreaChart(props) {
    const visiblePoints = React.useMemo(() => {
      if (props.points.length <= props.range) return props.points;
      return props.points.slice(-props.range);
    }, [props.points, props.range]);
    const mappedPoints = visiblePoints.map((pt) => ({
      id: pt.date,
      label: pt.labelShort,
      value: getMetricValue(pt, props.metric),
      isPartialToday: pt.isPartialToday,
      tooltipTitle: pt.isPartialToday ? `${pt.labelShort} (hoje, parcial)` : pt.labelShort,
      tooltipValue: formatMetricValue(getMetricValue(pt, props.metric), props.metric),
      tooltipSub: `${formatCompactTokensPtBr(pt.tokens)} tokens, ${formatIntegerPtBr(pt.requests)} requisições`
    }));
    const avgLabel = props.avgValue !== null && Number.isFinite(props.avgValue) && props.avgValue > 0 ? `média 7d ${formatMetricValue(props.avgValue, props.metric)}` : void 0;
    return h(SharedTrendAreaChart, {
      points: mappedPoints,
      width: 680,
      height: 160,
      accentColor: "var(--ov-accent)",
      panelBgColor: "var(--ov-bg-panel)",
      gridColor: "var(--ov-border)",
      mutedColor: "var(--ov-fg-ter)",
      borderStrongColor: "var(--ov-border-strong)",
      surfaceInsetColor: "var(--ov-surface-inset)",
      avgValue: props.avgValue,
      avgLabel,
      ariaLabel: `Curva de ${props.metric} dos últimos ${props.range} dias`,
      emptyLabel: "Sem pontos de uso registrados neste período.",
      wrapperAttr: { "data-overview-chart": "true" }
    });
  }
  return function OverviewTab(props) {
    var _a, _b, _c, _d, _e, _f;
    const [snapshot, setSnapshot] = React.useState(
      () => props.initialSnapshot ?? null
    );
    const [loading, setLoading] = React.useState(
      () => props.initialLoading ?? (!props.initialSnapshot && Boolean(props.token || props.loadToken))
    );
    const [metric, setMetric] = React.useState("cost");
    const [range, setRange] = React.useState(30);
    const [moneyMode, setMoneyMode] = React.useState("group");
    const nowMs = props.nowMs ?? Date.now();
    const refresh = React.useCallback(async () => {
      if (props.initialSnapshot && !props.token && !props.loadToken) return;
      setLoading(true);
      try {
        let tok = String(props.token || "").trim();
        if (!tok && typeof props.loadToken === "function") {
          tok = String(await props.loadToken() || "").trim();
        }
        const next = await loadOverviewData(ctx, {
          token: tok,
          nowMs: props.nowMs,
          catalogSnapshot: props.catalogSnapshot
        });
        setSnapshot(next);
        if (typeof props.onRefresh === "function") props.onRefresh();
      } finally {
        setLoading(false);
      }
    }, [props.token, props.loadToken, props.initialSnapshot, props.nowMs, props.catalogSnapshot]);
    React.useEffect(() => {
      if (props.initialSnapshot) {
        setSnapshot(props.initialSnapshot);
        setLoading(Boolean(props.initialLoading));
        return;
      }
      if (!props.token && !props.loadToken) return;
      void refresh();
    }, [props.initialSnapshot, props.initialLoading, props.token, refresh]);
    const showSkeleton = loading && !snapshot;
    const balanceBlock = (snapshot == null ? void 0 : snapshot.balance) ?? null;
    const trendBlock = (snapshot == null ? void 0 : snapshot.trend) ?? null;
    const avgForMetric = getAverageForMetric(snapshot, metric);
    const runwaySentence = ((_a = trendBlock == null ? void 0 : trendBlock.data) == null ? void 0 : _a.runway.sentence) || "Ainda sem histórico para estimar a duração do saldo";
    const heroSection = h(
      "section",
      { className: "ov-card", "data-overview-block": "autonomy" },
      showSkeleton ? h(
        React.Fragment,
        null,
        h("span", { className: "ov-skel", style: { width: "120px", height: "14px" } }),
        h("span", { className: "ov-skel", style: { width: "210px", height: "36px" } }),
        h("span", { className: "ov-skel", style: { width: "68%", height: "16px" } }),
        h("span", { className: "ov-skel", style: { width: "100%", height: "148px" } })
      ) : h(
        React.Fragment,
        null,
        h(
          "div",
          { className: "ov-hero-top" },
          h(
            "div",
            { className: "ov-hero-balance-wrap" },
            h("span", { className: "ov-hero-kicker" }, "Saldo disponível"),
            (balanceBlock == null ? void 0 : balanceBlock.status) === "error" ? h(
              "div",
              { className: "ov-block-error", "data-block-error": "balance" },
              formatBlockErrorMessage("o saldo", balanceBlock.error)
            ) : h(
              "div",
              { className: "ov-hero-balance", "data-overview-balance": "true" },
              formatCurrencyPtBr(((_b = balanceBlock == null ? void 0 : balanceBlock.data) == null ? void 0 : _b.balanceUsd) ?? null)
            ),
            h(
              "p",
              { className: "ov-hero-sentence", "data-overview-runway": "true" },
              runwaySentence
            )
          ),
          h(
            "div",
            { className: "ov-controls-row" },
            h(
              "div",
              { className: "ov-seg", role: "group", "aria-label": "Métrica da curva" },
              [
                { id: "cost", label: "Custo" },
                { id: "tokens", label: "Tokens" },
                { id: "requests", label: "Requisições" }
              ].map(
                (opt) => h(
                  "button",
                  {
                    key: opt.id,
                    type: "button",
                    className: "ov-seg-btn",
                    "data-metric": opt.id,
                    "data-active": metric === opt.id ? "true" : "false",
                    onClick: () => setMetric(opt.id)
                  },
                  opt.label
                )
              )
            ),
            h(
              "div",
              { className: "ov-seg", role: "group", "aria-label": "Janela da curva" },
              [
                { id: 7, label: "7 dias" },
                { id: 30, label: "30 dias" }
              ].map(
                (opt) => h(
                  "button",
                  {
                    key: opt.id,
                    type: "button",
                    className: "ov-seg-btn",
                    "data-range": String(opt.id),
                    "data-active": range === opt.id ? "true" : "false",
                    onClick: () => setRange(opt.id)
                  },
                  opt.label
                )
              )
            ),
            h(
              "button",
              {
                type: "button",
                className: "ov-refresh-btn",
                disabled: loading,
                onClick: () => void refresh()
              },
              loading ? "Atualizando..." : "Atualizar"
            )
          )
        ),
        (trendBlock == null ? void 0 : trendBlock.status) === "error" ? h(
          "div",
          { className: "ov-block-error", "data-block-error": "trend" },
          formatBlockErrorMessage("a curva de gasto", trendBlock.error)
        ) : h(SpendAreaChart, {
          points: ((_c = trendBlock == null ? void 0 : trendBlock.data) == null ? void 0 : _c.points) || [],
          metric,
          range,
          avgValue: avgForMetric
        }),
        h(
          "div",
          { className: "ov-hero-foot" },
          h(BlockMeta, {
            block: trendBlock ?? balanceBlock,
            sourceLabel: "NexusMind API",
            nowMs
          }),
          ((balanceBlock == null ? void 0 : balanceBlock.status) === "stale" || (trendBlock == null ? void 0 : trendBlock.status) === "stale") && h(
            "span",
            { className: "ov-stale-note" },
            "Exibindo último snapshot em cache enquanto o gateway responde."
          )
        )
      )
    );
    const todayBlock = (snapshot == null ? void 0 : snapshot.today) ?? null;
    const todayData = (todayBlock == null ? void 0 : todayBlock.data) ?? null;
    const todaySection = h(
      "section",
      { className: "ov-today-wrap", "data-overview-block": "today" },
      h(
        "div",
        { className: "ov-today-head" },
        h("h2", { className: "ov-section-title" }, "Hoje"),
        h(BlockMeta, { block: todayBlock, sourceLabel: "dashboard/stats", nowMs })
      ),
      showSkeleton ? h(
        "div",
        { style: { padding: "14px 18px", display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px" } },
        [0, 1, 2, 3].map(
          (i) => h("span", { key: i, className: "ov-skel", style: { height: "54px" } })
        )
      ) : (todayBlock == null ? void 0 : todayBlock.status) === "error" ? h(
        "div",
        { style: { padding: "14px 18px" } },
        h(
          "div",
          { className: "ov-block-error", "data-block-error": "today" },
          formatBlockErrorMessage("os dados de hoje", todayBlock.error)
        )
      ) : h(
        "div",
        { className: "ov-today" },
        h(
          "div",
          { className: "ov-today-cell" },
          h("span", { className: "ov-today-label" }, "Gasto até agora"),
          h("span", { className: "ov-today-val" }, formatCurrencyPtBr((todayData == null ? void 0 : todayData.costUsd) ?? null)),
          (todayData == null ? void 0 : todayData.costDelta.label) ? h(
            "span",
            {
              className: "ov-today-delta",
              "data-tone": todayData.costDelta.tone
            },
            todayData.costDelta.label
          ) : null
        ),
        h(
          "div",
          { className: "ov-today-cell" },
          h("span", { className: "ov-today-label" }, "Tokens"),
          h("span", { className: "ov-today-val" }, formatCompactTokensPtBr((todayData == null ? void 0 : todayData.tokens) ?? null)),
          (todayData == null ? void 0 : todayData.tokensDelta.label) ? h(
            "span",
            {
              className: "ov-today-delta",
              "data-tone": todayData.tokensDelta.tone
            },
            todayData.tokensDelta.label
          ) : null
        ),
        h(
          "div",
          { className: "ov-today-cell" },
          h("span", { className: "ov-today-label" }, "Requisições"),
          h("span", { className: "ov-today-val" }, formatIntegerPtBr((todayData == null ? void 0 : todayData.requests) ?? null)),
          (todayData == null ? void 0 : todayData.requestsDelta.label) ? h(
            "span",
            {
              className: "ov-today-delta",
              "data-tone": todayData.requestsDelta.tone
            },
            todayData.requestsDelta.label
          ) : null
        ),
        h(
          "div",
          { className: "ov-today-cell" },
          h("span", { className: "ov-today-label" }, "Até o primeiro token"),
          h("span", { className: "ov-today-val" }, formatLatencyPtBr((todayData == null ? void 0 : todayData.ttftMs) ?? null)),
          h("span", { className: "ov-today-delta", "data-tone": "neutral" }, "mediana p50")
        )
      )
    );
    const moneyBlock = (snapshot == null ? void 0 : snapshot.money) ?? null;
    const moneyItems = moneyMode === "group" ? ((_d = moneyBlock == null ? void 0 : moneyBlock.data) == null ? void 0 : _d.groups) || [] : ((_e = moneyBlock == null ? void 0 : moneyBlock.data) == null ? void 0 : _e.models) || [];
    const maxMoneyCost = moneyItems.reduce((m, item) => Math.max(m, item.costUsd), 0);
    const moneyCard = h(
      "section",
      { className: "ov-card", "data-overview-block": "money" },
      h(
        "div",
        { className: "ov-section-head" },
        h(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: "2px" } },
          h("h2", { className: "ov-section-title" }, "Para onde vai o dinheiro"),
          h(
            "span",
            { className: "ov-hint" },
            ((_f = moneyBlock == null ? void 0 : moneyBlock.data) == null ? void 0 : _f.sampleNotice) ? `Últimos 30 dias (${moneyBlock.data.sampleNotice})` : "Últimos 30 dias"
          )
        ),
        h(
          "div",
          { className: "ov-seg", role: "group", "aria-label": "Agrupar gasto" },
          [
            { id: "group", label: "Grupo" },
            { id: "model", label: "Modelo" }
          ].map(
            (opt) => h(
              "button",
              {
                key: opt.id,
                type: "button",
                className: "ov-seg-btn",
                "data-money-mode": opt.id,
                "data-active": moneyMode === opt.id ? "true" : "false",
                onClick: () => setMoneyMode(opt.id)
              },
              opt.label
            )
          )
        )
      ),
      showSkeleton ? h(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "12px" } },
        [0, 1, 2, 3].map(
          (i) => h("span", { key: i, className: "ov-skel", style: { height: "28px" } })
        )
      ) : (moneyBlock == null ? void 0 : moneyBlock.status) === "error" ? h(
        "div",
        { className: "ov-block-error", "data-block-error": "money" },
        formatBlockErrorMessage("a distribuição de gasto", moneyBlock.error)
      ) : moneyItems.length === 0 ? h(
        "div",
        { style: { fontSize: "12.5px", color: "var(--ov-fg-ter)", padding: "8px 0" } },
        "Nenhum gasto registrado nos últimos 30 dias."
      ) : h(
        "div",
        { className: "ov-bars" },
        moneyItems.slice(0, 8).map((item) => {
          const barPct = maxMoneyCost > 0 && item.costUsd > 0 ? Math.max(3, Math.min(100, item.costUsd / maxMoneyCost * 100)) : 0;
          return h(
            "div",
            { key: item.id, className: "ov-bar-row", "data-money-item": item.name },
            h(
              "div",
              { className: "ov-bar-head" },
              h(
                "span",
                { className: "ov-bar-name", "data-unused": item.unused ? "true" : "false" },
                item.name
              ),
              h(
                "span",
                { className: "ov-bar-right" },
                !item.unused && h("span", { className: "ov-bar-cost" }, formatCurrencyPtBr(item.costUsd)),
                h("span", { className: "ov-bar-sub" }, item.subtitle)
              )
            ),
            h(
              "div",
              { className: "ov-bar-track" },
              h("div", {
                className: "ov-bar-fill",
                style: { width: `${barPct.toFixed(1)}%` }
              })
            )
          );
        })
      )
    );
    const healthBlock = (snapshot == null ? void 0 : snapshot.health) ?? null;
    const healthRows = (healthBlock == null ? void 0 : healthBlock.data) || [];
    const healthCard = h(
      "section",
      { className: "ov-card", "data-overview-block": "health" },
      h(
        "div",
        { className: "ov-section-head" },
        h(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: "2px" } },
          h("h2", { className: "ov-section-title" }, "Saúde dos grupos"),
          h("span", { className: "ov-hint" }, "Últimas 24 horas")
        ),
        h(BlockMeta, { block: healthBlock, sourceLabel: "channel-monitor-v2", nowMs })
      ),
      showSkeleton ? h(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "12px" } },
        [0, 1, 2, 3].map(
          (i) => h("span", { key: i, className: "ov-skel", style: { height: "30px" } })
        )
      ) : (healthBlock == null ? void 0 : healthBlock.status) === "error" ? h(
        "div",
        { className: "ov-block-error", "data-block-error": "health" },
        formatBlockErrorMessage("a saúde dos grupos", healthBlock.error)
      ) : healthRows.length === 0 ? h(
        "div",
        { style: { fontSize: "12.5px", color: "var(--ov-fg-ter)", padding: "8px 0" } },
        "Sem medição de saúde ainda"
      ) : h(
        "div",
        { className: "ov-health-list" },
        healthRows.map(
          (row) => h(
            "div",
            { key: row.id, className: "ov-health-row", "data-health-group": row.name },
            h(
              "div",
              { className: "ov-health-main" },
              h(
                "span",
                { className: "ov-health-name-wrap" },
                h("span", { className: "ov-dot", "data-tone": row.tone, "aria-hidden": "true" }),
                h("span", { className: "ov-health-name" }, row.name)
              ),
              h(
                "span",
                { className: "ov-health-metrics" },
                h("span", null, formatPercentPtBr(row.availabilityPct, 1)),
                h("span", { style: { color: "var(--ov-fg-ter)" } }, formatLatencyPtBr(row.ttftP50Ms))
              )
            ),
            row.cause && h(
              "div",
              { className: "ov-health-cause", "data-tone": row.tone },
              row.cause
            )
          )
        )
      )
    );
    const agentsBlock = (snapshot == null ? void 0 : snapshot.agents) ?? null;
    const agentsData = (agentsBlock == null ? void 0 : agentsBlock.data) ?? null;
    const attributedAgents = ((agentsData == null ? void 0 : agentsData.report.agents) || []).filter(
      (a) => a.agent !== UNATTRIBUTED_AGENT
    );
    const maxAgentCost = attributedAgents.reduce((m, a) => Math.max(m, a.actual_cost), 0);
    const agentsCard = h(
      "section",
      { className: "ov-card", "data-overview-block": "agents" },
      h(
        "div",
        { className: "ov-section-head" },
        h(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: "2px" } },
          h("h2", { className: "ov-section-title" }, "Gasto por agente"),
          h(
            "span",
            { className: "ov-hint" },
            (agentsData == null ? void 0 : agentsData.sampleNotice) ? `Quem do Buzz está consumindo o saldo (${agentsData.sampleNotice})` : "Quem do Buzz está consumindo o saldo"
          )
        ),
        h(BlockMeta, { block: agentsBlock, sourceLabel: "usage", nowMs })
      ),
      showSkeleton ? h("span", { className: "ov-skel", style: { height: "72px" } }) : (agentsBlock == null ? void 0 : agentsBlock.status) === "error" ? h(
        "div",
        { className: "ov-block-error", "data-block-error": "agents" },
        formatBlockErrorMessage("o gasto por agente", agentsBlock.error)
      ) : !(agentsData == null ? void 0 : agentsData.hasAttributedAgents) || attributedAgents.length === 0 ? h(
        "div",
        { className: "ov-empty-agents", "data-agents-empty-state": "true" },
        h(
          "p",
          null,
          h("strong", null, "Os agentes ainda não se identificam ao roteador. "),
          "Ative a identificação para ver o gasto de cada agente aqui e nos KPIs do OrgFy. A sincronização grava uma chave local por agente; nada muda na sua conta do NexusMind."
        ),
        h(
          "div",
          { className: "ov-empty-agents-cta" },
          h(
            "button",
            {
              type: "button",
              className: "ov-btn-disabled",
              disabled: true,
              "aria-disabled": "true"
            },
            "Ativar identificação"
          ),
          h("span", { className: "ov-hint" }, "Aguardando liberação")
        )
      ) : h(
        "div",
        { className: "ov-bars" },
        attributedAgents.map((ag) => {
          const pct = maxAgentCost > 0 && ag.actual_cost > 0 ? Math.max(3, Math.min(100, ag.actual_cost / maxAgentCost * 100)) : 0;
          return h(
            "div",
            { key: ag.agent, className: "ov-bar-row", "data-agent-row": ag.agent },
            h(
              "div",
              { className: "ov-bar-head" },
              h("span", { className: "ov-bar-name" }, ag.agent),
              h(
                "span",
                { className: "ov-bar-right" },
                h("span", { className: "ov-bar-cost" }, formatCurrencyPtBr(ag.actual_cost)),
                h(
                  "span",
                  { className: "ov-bar-sub" },
                  `${formatIntegerPtBr(ag.requests)} ${ag.requests === 1 ? "requisição" : "requisições"}`
                )
              )
            ),
            h(
              "div",
              { className: "ov-bar-track" },
              h("div", {
                className: "ov-bar-fill",
                style: { width: `${pct.toFixed(1)}%` }
              })
            )
          );
        })
      )
    );
    return h(
      "div",
      { className: "ov-root", "data-overview-tab": "true" },
      h("style", { "data-overview-tab-css": "true" }, OVERVIEW_TAB_CSS),
      heroSection,
      todaySection,
      h("div", { className: "ov-grid2" }, moneyCard, healthCard),
      agentsCard
    );
  };
}
const NEXUSMIND_PORTAL_ORIGIN = "https://nexusmind.digital";
const NEXUSMIND_RECHARGE_URL = `${NEXUSMIND_PORTAL_ORIGIN}/redeem`;
const DEFAULT_WORKSPACE_SECTION = "overview";
function formatUsdPtBr(value) {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(safe).replace(/\u00a0/g, " ");
}
function buildV3ShellTabs(opts = {}) {
  const activeModelsCount = Number(opts.activeModelsCount || 0);
  const agentsCount = Number(opts.agentsCount || 0);
  return [
    { id: "overview", label: "Visão geral" },
    { id: "usage", label: "Uso" },
    { id: "models", label: "Modelos", count: activeModelsCount > 0 ? activeModelsCount : void 0 },
    { id: "routing", label: "Roteamento" },
    { id: "quality", label: "Qualidade" },
    { id: "agents", label: "Agentes", count: agentsCount > 0 ? agentsCount : void 0 },
    ...opts.devShowcaseEnabled ? [{ id: "showcase", label: "Vitrine (dev)" }] : []
  ];
}
const MODELS_TAB_BULK_ACTIONS = Object.freeze([
  { id: "enable_filtered", label: "Ativar filtrados", destructive: false },
  {
    id: "disable_filtered",
    label: "Desativar filtrados",
    destructive: true,
    confirmTitle: "Desativar modelos filtrados?",
    confirmDescription: "Os modelos ativos no filtro atual serão ocultados do catálogo e removidos na próxima sincronização."
  },
  {
    id: "disable_free",
    label: "Desativar modelos :free",
    destructive: true,
    confirmTitle: "Desativar modelos :free?",
    confirmDescription: "Todos os modelos gratuitos (:free) do catálogo serão desativados para evitar limites de taxa."
  },
  { id: "test_visible", label: "Testar visíveis", destructive: false },
  { id: "qualify_visible", label: "Qualificar visíveis", destructive: false },
  { id: "protect_vips", label: "Proteger VIPs", destructive: false },
  {
    id: "disable_unavailable",
    label: "Desativar com erro",
    destructive: true,
    confirmTitle: "Desativar modelos com falha no teste?",
    confirmDescription: "Modelos que falharam nos testes recentes serão desativados do catálogo local."
  },
  { id: "refresh_catalog", label: "Atualizar catálogo", destructive: false }
]);
function formatModelUsageSubtext(agentCount) {
  const safe = Number.isFinite(agentCount) ? Math.max(0, Math.floor(agentCount)) : 0;
  if (safe === 0) return "Ainda não usado";
  if (safe === 1) return "Usado por 1 agente";
  return `Usado por ${safe} agentes`;
}
function formatModelSpend30dPtBr(usd) {
  if (typeof usd !== "number" || !Number.isFinite(usd) || usd <= 0) return "—";
  return formatUsdPtBr(usd);
}
function formatModelLatencyP50PtBr(ms) {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms <= 0) return "—";
  if (ms < 1e3) return `${Math.round(ms)} ms`;
  return `${(ms / 1e3).toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  })} s`;
}
function formatHiddenDisabledNotice(disabledCount, showDisabled) {
  const n = Math.max(0, Math.floor(disabledCount));
  if (showDisabled) {
    return {
      text: n === 1 ? "1 modelo desativado exibido ao final da lista." : `${n} modelos desativados exibidos ao final da lista.`,
      actionLabel: "Ocultar desativados"
    };
  }
  return {
    text: n === 1 ? "1 modelo desativado está oculto." : `${n} modelos desativados estão ocultos.`,
    actionLabel: "Mostrar desativados"
  };
}
function countAgentsByModelFromSnapshot(ctx) {
  var _a, _b;
  const counts = {};
  try {
    const snap = ((_b = (_a = ctx == null ? void 0 : ctx.agents) == null ? void 0 : _a.snapshot) == null ? void 0 : _b.call(_a)) || {};
    const seenKeys = /* @__PURE__ */ new Set();
    for (const pool of [snap.agents, snap.running]) {
      if (!Array.isArray(pool)) continue;
      for (const raw of pool) {
        const key = String((raw == null ? void 0 : raw.key) || "");
        if (!key || seenKeys.has(key)) continue;
        seenKeys.add(key);
        const cfg = (raw == null ? void 0 : raw.config) && typeof raw.config === "object" ? raw.config : {};
        const model = String((cfg == null ? void 0 : cfg.model) || "").trim();
        if (!model) continue;
        counts[model] = (counts[model] ?? 0) + 1;
      }
    }
  } catch {
  }
  return counts;
}
function resolveModelRowStatus(params) {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i;
  if (params.isDisabled) {
    return { state: "disabled", label: "Desativado", tone: "disabled" };
  }
  if (((_a = params.testRes) == null ? void 0 : _a.status) === "testing" || ((_b = params.qualRes) == null ? void 0 : _b.status) === "testing") {
    return { state: "testing", label: "Testando...", tone: "info" };
  }
  if (((_c = params.testRes) == null ? void 0 : _c.status) === "error") {
    return {
      state: "error",
      label: "Falha no teste",
      tone: "danger",
      detail: params.testRes.errorMsg || "Falha no teste de conectividade"
    };
  }
  if (((_d = params.qualRes) == null ? void 0 : _d.status) === "rejected") {
    return {
      state: "error",
      label: "Falha no teste",
      tone: "danger",
      detail: params.qualRes.error || "Reprovado na qualificação de Tier"
    };
  }
  const monitorHealth = String(((_e = params.monitor) == null ? void 0 : _e.health) || "").trim().toLowerCase();
  const monitorErrRate = typeof ((_f = params.monitor) == null ? void 0 : _f.errorRate) === "number" ? params.monitor.errorRate : 0;
  const quarantineExp = ((_g = params.quarantine) == null ? void 0 : _g.expiresAt) ? Date.parse(params.quarantine.expiresAt) : NaN;
  const isQuarantined = Boolean(
    params.quarantine && (!Number.isFinite(quarantineExp) || quarantineExp > Date.now())
  );
  const benchDegraded = Boolean(
    params.qualityBench && (!params.qualityBench.online || params.qualityBench.toolCallOk === false)
  );
  if (isQuarantined || monitorHealth === "degraded" || monitorHealth === "warning" || monitorHealth === "critical" || monitorErrRate >= 0.05 || benchDegraded) {
    const detail = isQuarantined ? ((_h = params.quarantine) == null ? void 0 : _h.reason) || "Modelo em quarentena temporária" : monitorErrRate >= 0.05 ? `Taxa de erro de ${Math.round(monitorErrRate * 100)}% nas últimas 24 h` : benchDegraded ? ((_i = params.qualityBench) == null ? void 0 : _i.errorMsg) || "Instabilidade detectada no benchmark" : "Canal degradado nas últimas 24 h";
    return { state: "unstable", label: "Instável", tone: "warn", detail };
  }
  return { state: "active", label: "Ativo", tone: "ok" };
}
function resolveShortGroupLabel(groupId, activeGroupsMap) {
  const grp = activeGroupsMap[groupId];
  const raw = String((grp == null ? void 0 : grp.groupName) || (grp == null ? void 0 : grp.platformLabel) || groupId.replace(/^nexusmind_/, "") || "Geral").trim();
  const stripped = raw.replace(/^saldo\s+/i, "").replace(/[-\s]+saldo$/i, "").trim();
  return stripped || (grp == null ? void 0 : grp.platformLabel) || raw || "Geral";
}
function prepareModelsList(input) {
  const disabledSet = new Set(input.disabledModels || []);
  const spendMap = input.spendByModel || {};
  const monitorMap = input.monitorByModel || {};
  const agentCounts = input.agentCountsByModel || {};
  const usageCache = input.usageByModelCache || {};
  const tests = input.modelTests || {};
  const quals = input.modelQualifications || {};
  const bench = input.qualityBench || {};
  const quarantines = input.quarantines || {};
  const q = String(input.searchQuery || "").trim().toLowerCase();
  const groupCounts = { all: 0 };
  for (const g of input.activeGroups) {
    groupCounts[g.id] = 0;
  }
  const activeRows = [];
  const disabledRows = [];
  for (const item of input.models || []) {
    const mid = String((item == null ? void 0 : item.id) || "").trim();
    if (!mid) continue;
    const grps = input.getModelGroups(item, input.activeGroupsMap);
    const isDisabled = disabledSet.has(mid);
    if (!isDisabled) {
      groupCounts.all += 1;
      for (const gid of grps) {
        groupCounts[gid] = (groupCounts[gid] ?? 0) + 1;
      }
    }
    if (input.selectedGroup !== "all" && !grps.includes(input.selectedGroup)) {
      continue;
    }
    const primaryGroupId = (input.selectedGroup !== "all" && grps.includes(input.selectedGroup) ? input.selectedGroup : null) || (item.primaryGroup && input.activeGroupsMap[item.primaryGroup] ? item.primaryGroup : null) || grps[0] || "nexusmind_openai";
    const groupLabel = resolveShortGroupLabel(primaryGroupId, input.activeGroupsMap);
    if (q && !mid.toLowerCase().includes(q) && !groupLabel.toLowerCase().includes(q)) {
      continue;
    }
    const agentCount = Number(agentCounts[mid] ?? 0);
    const cachedUsage = usageCache[mid];
    const rawSpend = typeof spendMap[mid] === "number" ? spendMap[mid] : typeof (cachedUsage == null ? void 0 : cachedUsage.actual_cost) === "number" ? cachedUsage.actual_cost : typeof (cachedUsage == null ? void 0 : cachedUsage.cost) === "number" ? cachedUsage.cost : null;
    const spend30dUsd = typeof rawSpend === "number" && Number.isFinite(rawSpend) && rawSpend > 0 ? rawSpend : null;
    const testRes = tests[mid];
    const qualRes = quals[mid];
    const monitor = monitorMap[mid];
    const benchEntry = bench[mid];
    const rawLatency = typeof (monitor == null ? void 0 : monitor.p50Ms) === "number" && monitor.p50Ms > 0 ? monitor.p50Ms : typeof (testRes == null ? void 0 : testRes.latency) === "number" && testRes.latency > 0 ? testRes.latency : typeof (benchEntry == null ? void 0 : benchEntry.latencyMs) === "number" && benchEntry.latencyMs > 0 ? benchEntry.latencyMs : typeof (cachedUsage == null ? void 0 : cachedUsage.avgLatencyMs) === "number" && cachedUsage.avgLatencyMs > 0 ? cachedUsage.avgLatencyMs : null;
    const status = resolveModelRowStatus({
      isDisabled,
      testRes,
      qualRes,
      monitor,
      qualityBench: benchEntry,
      quarantine: quarantines[mid]
    });
    const accessMode = input.vipPolicy ? getModelAccessMode(mid, primaryGroupId, input.vipPolicy, input.disabledModels) : isDisabled ? "blocked" : "auto";
    const row = {
      id: mid,
      item,
      isDisabled,
      groupId: primaryGroupId,
      groupLabel,
      agentCount,
      usageSubtext: formatModelUsageSubtext(agentCount),
      spend30dUsd,
      latencyP50Ms: rawLatency,
      status,
      accessMode,
      testRes,
      qualRes
    };
    if (isDisabled) {
      disabledRows.push(row);
    } else {
      activeRows.push(row);
    }
  }
  activeRows.sort((a, b) => {
    const sa = a.spend30dUsd ?? 0;
    const sb = b.spend30dUsd ?? 0;
    if (sb !== sa) return sb - sa;
    if (b.agentCount !== a.agentCount) return b.agentCount - a.agentCount;
    return a.id.localeCompare(b.id);
  });
  disabledRows.sort((a, b) => a.id.localeCompare(b.id));
  const visibleRows = input.showDisabled ? [...activeRows, ...disabledRows] : [...activeRows];
  return {
    visibleRows,
    activeRows,
    disabledRows,
    activeCount: activeRows.length,
    disabledCount: disabledRows.length,
    totalInScope: activeRows.length + disabledRows.length,
    groupCounts
  };
}
function getLast30DaysRange(now = /* @__PURE__ */ new Date()) {
  const end = new Date(now.getTime());
  const start = new Date(now.getTime());
  start.setDate(start.getDate() - 29);
  const fmt = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return { start_date: fmt(start), end_date: fmt(end) };
}
const MODELS_TAB_CSS = `
[data-nexusmind-root="true"] .nm-models-wrap {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-search {
  flex: 1 1 210px;
  min-width: 150px;
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  color: var(--nm-fg);
  border-radius: 10px;
  padding: 7px 12px;
  font-size: 13.5px;
  outline: none;
  transition: border-color 0.12s ease;
}

[data-nexusmind-root="true"] .nm-models-search::placeholder {
  color: var(--nm-muted);
}

[data-nexusmind-root="true"] .nm-models-search:focus {
  border-color: var(--nm-primary-border);
}

[data-nexusmind-root="true"] .nm-models-seg-scroll {
  max-width: 100%;
  overflow-x: auto;
  scrollbar-width: none;
  flex-shrink: 1;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-seg-scroll::-webkit-scrollbar {
  display: none;
}

[data-nexusmind-root="true"] .nm-models-seg {
  display: inline-flex;
  align-items: center;
  flex-wrap: nowrap;
  background: var(--nm-inset);
  border-radius: 10px;
  padding: 3px;
  gap: 2px;
  max-width: 100%;
  overflow-x: auto;
  white-space: nowrap;
  scrollbar-width: none;
}

[data-nexusmind-root="true"] .nm-models-seg::-webkit-scrollbar {
  display: none;
}

[data-nexusmind-root="true"] .nm-models-seg-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 0;
  background: transparent;
  padding: 5px 10px;
  border-radius: 8px;
  color: var(--nm-fg-secondary);
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background 0.12s ease, color 0.12s ease;
}

[data-nexusmind-root="true"] .nm-models-seg-count {
  font-size: 11.5px;
  font-weight: 400;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

[data-nexusmind-root="true"] .nm-models-seg-btn[aria-pressed="true"] .nm-models-seg-count {
  color: var(--nm-fg-secondary);
}

[data-nexusmind-root="true"] .nm-models-seg-btn:hover:not(:disabled) {
  color: var(--nm-fg);
}

[data-nexusmind-root="true"] .nm-models-seg-btn[aria-pressed="true"] {
  background: var(--nm-card);
  color: var(--nm-fg);
  font-weight: 600;
  box-shadow: 0 0 0 1px var(--nm-border);
}

[data-nexusmind-root="true"] .nm-models-seg-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

[data-nexusmind-root="true"] .nm-models-actions-anchor {
  position: relative;
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}

[data-nexusmind-root="true"] .nm-models-menu-trigger {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  color: var(--nm-fg);
  border-radius: 10px;
  padding: 7px 12px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, border-color 0.12s ease;
}

[data-nexusmind-root="true"] .nm-models-menu-trigger:hover {
  background: var(--nm-surface);
  border-color: var(--nm-border-strong);
}

[data-nexusmind-root="true"] .nm-models-popover {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 30;
  min-width: 220px;
  padding: 6px;
  border-radius: 12px;
  background: var(--nm-card);
  border: 1px solid var(--nm-border-strong);
  box-shadow: 0 10px 28px color-mix(in srgb, CanvasText 18%, transparent);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

[data-nexusmind-root="true"] .nm-models-menu-item {
  width: 100%;
  border: 0;
  background: transparent;
  color: var(--nm-fg);
  text-align: left;
  padding: 7px 10px;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

[data-nexusmind-root="true"] .nm-models-menu-item:hover:not(:disabled) {
  background: var(--nm-surface);
}

[data-nexusmind-root="true"] .nm-models-menu-item[data-destructive="true"] {
  color: var(--nm-danger);
}

[data-nexusmind-root="true"] .nm-models-menu-item:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

[data-nexusmind-root="true"] .nm-models-menu-sep {
  height: 1px;
  background: var(--nm-border);
  margin: 4px 4px;
}

[data-nexusmind-root="true"] .nm-models-menu-section-label {
  font-size: 11.5px;
  color: var(--nm-muted);
  padding: 4px 10px 2px;
}

[data-nexusmind-root="true"] .nm-models-confirm {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 12px;
  background: var(--nm-danger-soft);
  border: 1px solid var(--nm-danger-border);
  color: var(--nm-fg);
  font-size: 13px;
}

[data-nexusmind-root="true"] .nm-models-confirm-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-confirm-title {
  font-weight: 600;
  color: var(--nm-danger);
}

[data-nexusmind-root="true"] .nm-models-confirm-desc {
  font-size: 12.5px;
  color: var(--nm-fg-secondary);
}

[data-nexusmind-root="true"] .nm-models-confirm-btns {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

[data-nexusmind-root="true"] .nm-models-panel {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: 16px;
  overflow: visible;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 6.5rem 6.2rem 5rem 6.8rem auto;
  gap: 10px;
  align-items: center;
  padding: 10px 14px;
  border-top: 1px solid var(--nm-border);
  font-size: 13.5px;
  font-variant-numeric: tabular-nums;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-row.is-head {
  font-size: 12px;
  color: var(--nm-muted);
  border-top: 0;
  padding-top: 12px;
  padding-bottom: 10px;
}

[data-nexusmind-root="true"] .nm-models-row.is-disabled {
  opacity: 0.62;
}

[data-nexusmind-root="true"] .nm-models-name-wrap {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

[data-nexusmind-root="true"] .nm-models-name-col {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

[data-nexusmind-root="true"] .nm-models-name-line {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-name {
  font-weight: 550;
  color: var(--nm-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

[data-nexusmind-root="true"] .nm-models-row.is-disabled .nm-models-name {
  color: var(--nm-fg-secondary);
  text-decoration: none;
}

[data-nexusmind-root="true"] .nm-models-sub {
  font-size: 12px;
  color: var(--nm-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

[data-nexusmind-root="true"] .nm-models-cell-muted {
  color: var(--nm-fg-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

[data-nexusmind-root="true"] .nm-models-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--nm-fg);
  white-space: nowrap;
}

[data-nexusmind-root="true"] .nm-models-row.is-disabled .nm-models-status {
  color: var(--nm-muted);
}

[data-nexusmind-root="true"] .nm-models-row-actions {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  flex-shrink: 0;
}

[data-nexusmind-root="true"] .nm-models-row-confirm {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 6px;
  border-radius: 8px;
  background: var(--nm-danger-soft);
  border: 1px solid var(--nm-danger-border);
  font-size: 12px;
  color: var(--nm-fg);
}

[data-nexusmind-root="true"] .nm-models-footer {
  padding: 12px 16px;
  border-top: 1px solid var(--nm-border);
  font-size: 13px;
  color: var(--nm-fg-secondary);
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

[data-nexusmind-root="true"] .nm-models-linkbtn {
  border: 0;
  background: none;
  color: var(--nm-primary-text);
  cursor: pointer;
  padding: 0;
  font-size: 13px;
  font-weight: 600;
}

[data-nexusmind-root="true"] .nm-models-linkbtn:hover {
  text-decoration: underline;
}

[data-nexusmind-root="true"] .nm-models-empty {
  padding: 28px 18px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  color: var(--nm-fg-secondary);
  font-size: 13.5px;
}

[data-nexusmind-root="true"] .nm-models-source-note {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  font-size: 12px;
  color: var(--nm-muted);
}

[data-nexusmind-root="true"] .nm-models-skel-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 6.5rem 6.2rem 5rem 6.8rem 8.5rem;
  gap: 10px;
  align-items: center;
  padding: 13px 14px;
  border-top: 1px solid var(--nm-border);
}

[data-nexusmind-root="true"] .nm-models-mobile-meta {
  display: none;
}

@media (max-width: 760px) {
  [data-nexusmind-root="true"] .nm-models-row.is-head {
    display: none;
  }
  [data-nexusmind-root="true"] .nm-models-row {
    grid-template-columns: minmax(0, 1fr) auto;
    row-gap: 6px;
    padding: 12px 14px;
  }
  [data-nexusmind-root="true"] .nm-models-col-group,
  [data-nexusmind-root="true"] .nm-models-col-spend,
  [data-nexusmind-root="true"] .nm-models-col-latency,
  [data-nexusmind-root="true"] .nm-models-col-status {
    display: none;
  }
  [data-nexusmind-root="true"] .nm-models-mobile-meta {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 12px;
    font-size: 12.5px;
    color: var(--nm-fg-secondary);
  }
  [data-nexusmind-root="true"] .nm-models-skel-row {
    grid-template-columns: 1fr 4.5rem;
  }
  [data-nexusmind-root="true"] .nm-models-skel-row > :nth-child(n+3) {
    display: none;
  }
}
` + ICON_ACTION_CSS;
function createModelsTabComponent(ctx) {
  const React = ctx.react;
  const h = React.createElement;
  return function ModelsTab(props) {
    const [selectedGroup, setSelectedGroup] = React.useState("all");
    const [searchQuery, setSearchQuery] = React.useState("");
    const [showDisabled, setShowDisabled] = React.useState(Boolean(props.initialShowDisabled));
    const [bulkMenuOpen, setBulkMenuOpen] = React.useState(Boolean(props.initialBulkMenuOpen));
    const [pendingRowConfirm, setPendingRowConfirm] = React.useState(null);
    const hostIcons = React.useMemo(() => detectHostBrandIcons(ctx), []);
    const [pendingConfirm, setPendingConfirm] = React.useState(
      props.initialPendingConfirmAction ?? null
    );
    const [spendByModel, setSpendByModel] = React.useState(
      () => props.initialSpendByModel || {}
    );
    const [monitorByModel, setMonitorByModel] = React.useState(
      () => props.initialMonitorByModel || {}
    );
    const [telemetryNote, setTelemetryNote] = React.useState(null);
    const [agentCountsByModel, setAgentCountsByModel] = React.useState(
      () => props.initialAgentCountsByModel || countAgentsByModelFromSnapshot(ctx)
    );
    React.useEffect(() => {
      if (props.initialAgentCountsByModel) return;
      setAgentCountsByModel(countAgentsByModelFromSnapshot(ctx));
      const agentsApi = ctx == null ? void 0 : ctx.agents;
      if (typeof (agentsApi == null ? void 0 : agentsApi.subscribe) === "function") {
        try {
          const unsub = agentsApi.subscribe(() => {
            setAgentCountsByModel(countAgentsByModelFromSnapshot(ctx));
          });
          return () => {
            if (typeof unsub === "function") unsub();
          };
        } catch {
        }
      }
      return void 0;
    }, [props.initialAgentCountsByModel]);
    React.useEffect(() => {
      if (props.initialSpendByModel && props.initialMonitorByModel) return;
      let cancelled = false;
      const loadMetrics = async () => {
        var _a, _b, _c, _d, _e, _f;
        let tok = String(props.token || "").trim();
        if (!tok && typeof props.loadToken === "function") {
          try {
            tok = String(await props.loadToken() || "").trim();
          } catch {
          }
        }
        if (!tok || cancelled) return;
        const { start_date, end_date } = getLast30DaysRange();
        if (shouldUseMcp(tok)) {
          const mcpClient = createNexusMindMcpClient(ctx, { getToken: () => tok });
          const [logsAgg, routerMetrics] = await Promise.all([
            mcpClient.fetchPaginatedUsageLogs({ start_date, end_date, pageSize: 100, maxPages: 5 }).catch(() => null),
            getRouterMetrics(ctx).catch(() => null)
          ]);
          if (cancelled) return;
          if ((logsAgg == null ? void 0 : logsAgg.data) && Array.isArray(logsAgg.data.byModel)) {
            const nextSpend = {};
            for (const entry of logsAgg.data.byModel) {
              if (!(entry == null ? void 0 : entry.model)) continue;
              const val = typeof entry.actual_cost === "number" ? entry.actual_cost : entry.cost;
              if (typeof val === "number" && Number.isFinite(val)) {
                nextSpend[entry.model] = val;
              }
            }
            setSpendByModel(nextSpend);
            if (logsAgg.data.notice) {
              setTelemetryNote(`Gasto de 30 dias (${logsAgg.data.notice})`);
            } else if (logsAgg.status === "stale") {
              setTelemetryNote("Gasto de 30 dias em cache local");
            }
          }
          const routerByModel = routerMetrics == null ? void 0 : routerMetrics.by_model;
          if (routerByModel && typeof routerByModel === "object") {
            const nextMon = {};
            for (const [mid, m] of Object.entries(routerByModel)) {
              const p50 = typeof (m == null ? void 0 : m.p50_latency_ms) === "number" ? m.p50_latency_ms : null;
              const total = typeof (m == null ? void 0 : m.total) === "number" ? m.total : 0;
              const ok = typeof (m == null ? void 0 : m.ok) === "number" ? m.ok : total;
              const errRate = total > 0 ? Math.max(0, (total - ok) / total) : null;
              nextMon[mid] = {
                p50Ms: p50,
                health: errRate !== null && errRate >= 0.05 ? "degraded" : "healthy",
                errorRate: errRate
              };
            }
            setMonitorByModel(nextMon);
          }
          return;
        }
        const apiClient = createNexusMindApiClient(ctx, { getToken: () => tok });
        const wrappedCtx = wrapHostContextForChannelMonitor(ctx);
        const [modelsSpendRes, monitorModelsRes] = await Promise.all([
          apiClient.getDashboardModels({ start_date, end_date }).catch(() => null),
          fetchChannelMonitorModels(wrappedCtx, tok, { range: "24h" }).catch(() => null)
        ]);
        if (cancelled) return;
        if ((modelsSpendRes == null ? void 0 : modelsSpendRes.data) && Array.isArray(modelsSpendRes.data.models)) {
          const nextSpend = {};
          for (const entry of modelsSpendRes.data.models) {
            if (!(entry == null ? void 0 : entry.model)) continue;
            const val = typeof entry.actual_cost === "number" ? entry.actual_cost : entry.cost;
            if (typeof val === "number" && Number.isFinite(val)) {
              nextSpend[entry.model] = val;
            }
          }
          setSpendByModel(nextSpend);
          if (modelsSpendRes.status === "stale") {
            setTelemetryNote("Gasto de 30 dias em cache (API indisponível no momento)");
          }
        }
        if ((monitorModelsRes == null ? void 0 : monitorModelsRes.data) && Array.isArray(monitorModelsRes.data.items)) {
          const nextMon = {};
          for (const item of monitorModelsRes.data.items) {
            const mid = String((item == null ? void 0 : item.model) || "").trim();
            if (!mid) continue;
            const p50 = typeof ((_b = (_a = item == null ? void 0 : item.metrics) == null ? void 0 : _a.ttft) == null ? void 0 : _b.p50_ms) === "number" ? item.metrics.ttft.p50_ms : typeof ((_d = (_c = item == null ? void 0 : item.metrics) == null ? void 0 : _c.duration) == null ? void 0 : _d.p50_ms) === "number" ? item.metrics.duration.p50_ms : null;
            nextMon[mid] = {
              p50Ms: p50,
              health: ((_e = item == null ? void 0 : item.health) == null ? void 0 : _e.overall) ?? null,
              errorRate: typeof ((_f = item == null ? void 0 : item.metrics) == null ? void 0 : _f.error_rate) === "number" ? item.metrics.error_rate : null
            };
          }
          setMonitorByModel(nextMon);
        }
      };
      void loadMetrics();
      return () => {
        cancelled = true;
      };
    }, [props.token, props.models.length]);
    const prepared = React.useMemo(
      () => prepareModelsList({
        models: props.models,
        disabledModels: props.disabledModels,
        activeGroups: props.activeGroups,
        activeGroupsMap: props.activeGroupsMap,
        getModelGroups: props.getModelGroups,
        selectedGroup,
        searchQuery,
        showDisabled,
        spendByModel,
        monitorByModel,
        agentCountsByModel,
        usageByModelCache: props.usageByModelCache,
        modelTests: props.modelTests,
        modelQualifications: props.modelQualifications,
        qualityBench: props.qualityBench,
        quarantines: props.quarantines,
        vipPolicy: props.vipPolicy
      }),
      [
        props.models,
        props.disabledModels,
        props.activeGroups,
        props.activeGroupsMap,
        props.getModelGroups,
        selectedGroup,
        searchQuery,
        showDisabled,
        spendByModel,
        monitorByModel,
        agentCountsByModel,
        props.usageByModelCache,
        props.modelTests,
        props.modelQualifications,
        props.qualityBench,
        props.quarantines,
        props.vipPolicy
      ]
    );
    const executeBulkAction = (actionId) => {
      const scopedAllIds = [...prepared.activeRows, ...prepared.disabledRows].map((r) => r.id);
      const visibleActiveIds = prepared.activeRows.map((r) => r.id);
      setBulkMenuOpen(false);
      setPendingConfirm(null);
      switch (actionId) {
        case "enable_filtered":
          props.onEnableFilteredBulk(scopedAllIds);
          break;
        case "disable_filtered":
          props.onDisableFilteredBulk(visibleActiveIds.length > 0 ? visibleActiveIds : scopedAllIds);
          break;
        case "disable_free":
          props.onDisableFreeBulk();
          break;
        case "test_visible":
          void props.onBatchTestVisible(visibleActiveIds);
          break;
        case "qualify_visible":
          void props.onBatchQualifyVisible(visibleActiveIds);
          break;
        case "protect_vips":
          props.onQuickProtectVips();
          break;
        case "disable_unavailable":
          props.onBatchDisableUnavailable();
          break;
        case "refresh_catalog":
          if (props.onPullModels) void props.onPullModels();
          break;
      }
    };
    const handleSelectBulkAction = (action) => {
      setBulkMenuOpen(false);
      if (action.destructive) {
        setPendingConfirm(action.id);
        return;
      }
      executeBulkAction(action.id);
    };
    const groupTabItems = [
      { value: "all", label: "Todos", count: prepared.groupCounts.all ?? 0 },
      ...props.activeGroups.map((g) => ({
        value: g.id,
        label: resolveShortGroupLabel(g.id, props.activeGroupsMap),
        brand: g.platformKey || g.id,
        count: prepared.groupCounts[g.id] ?? 0,
        disabled: !g.enabled
      }))
    ];
    const groupTabsNode = h(
      "div",
      { className: "nm-models-seg-scroll" },
      h(
        "div",
        {
          className: "nm-models-seg",
          role: "group",
          "aria-label": "Grupo",
          "data-models-group-tabs": "true"
        },
        groupTabItems.map((item) => {
          const active = selectedGroup === item.value;
          const grpObj = item.value === "all" ? null : props.activeGroupsMap[item.value];
          return h(
            "button",
            {
              key: item.value,
              type: "button",
              className: "nm-models-seg-btn",
              "aria-pressed": active ? "true" : "false",
              disabled: Boolean(item.disabled),
              title: item.disabled && (grpObj == null ? void 0 : grpObj.disabledReason) ? grpObj.disabledReason : item.label,
              onClick: () => {
                if (item.disabled) return;
                setSelectedGroup(item.value);
              }
            },
            item.brand ? renderBrandIcon(React, {
              platform: item.brand,
              hostIcons,
              size: 16
            }) : null,
            h("span", null, item.label),
            h("span", { className: "nm-models-seg-count" }, String(item.count))
          );
        })
      )
    );
    const pendingDef = pendingConfirm ? MODELS_TAB_BULK_ACTIONS.find((a) => a.id === pendingConfirm) || null : null;
    const hiddenNotice = formatHiddenDisabledNotice(prepared.disabledCount, showDisabled);
    return h(
      "div",
      { className: "nm-models-wrap", "data-models-tab-v3": "true" },
      h("style", { "data-models-tab-css": "true" }, MODELS_TAB_CSS),
      // 1. Barra superior: busca + grupos dinâmicos em Tabs segmentado + menu "Ações"
      h(
        "div",
        { className: "nm-models-toolbar" },
        h("input", {
          type: "search",
          className: "nm-models-search",
          placeholder: "Buscar modelo",
          "aria-label": "Buscar modelo",
          value: searchQuery,
          onChange: (e) => {
            var _a;
            return setSearchQuery(String(((_a = e == null ? void 0 : e.target) == null ? void 0 : _a.value) ?? ""));
          }
        }),
        groupTabsNode,
        props.isOfflineGroups && h(
          "span",
          {
            className: "nm-pill",
            "data-tone": "warn",
            title: "Usando lista mínima offline porque a API da conta está indisponível"
          },
          "Sem conexão"
        ),
        h(
          "div",
          { className: "nm-models-actions-anchor" },
          h(
            "button",
            {
              type: "button",
              className: "nm-models-menu-trigger",
              "aria-haspopup": "menu",
              "aria-expanded": bulkMenuOpen ? "true" : "false",
              "data-models-bulk-trigger": "true",
              onClick: () => {
                setPendingRowConfirm(null);
                setBulkMenuOpen((v) => !v);
              }
            },
            "Ações ▾"
          ),
          bulkMenuOpen && h(
            "div",
            {
              className: "nm-models-popover",
              role: "menu",
              "aria-label": "Ações em massa",
              "data-models-bulk-menu": "true"
            },
            MODELS_TAB_BULK_ACTIONS.map(
              (action, idx) => h(
                React.Fragment,
                { key: action.id },
                idx === 3 || idx === 6 ? h("div", { className: "nm-models-menu-sep" }) : null,
                h(
                  "button",
                  {
                    type: "button",
                    role: "menuitem",
                    className: "nm-models-menu-item",
                    "data-action-id": action.id,
                    "data-destructive": action.destructive ? "true" : void 0,
                    onClick: () => handleSelectBulkAction(action)
                  },
                  action.label
                )
              )
            )
          )
        )
      ),
      // 2. Confirmação explícita para ações destrutivas em massa
      pendingDef && h(
        "div",
        {
          className: "nm-models-confirm",
          role: "alertdialog",
          "aria-label": pendingDef.confirmTitle || pendingDef.label,
          "data-models-confirm-dialog": pendingDef.id
        },
        h(
          "div",
          { className: "nm-models-confirm-text" },
          h("span", { className: "nm-models-confirm-title" }, pendingDef.confirmTitle || pendingDef.label),
          h(
            "span",
            { className: "nm-models-confirm-desc" },
            pendingDef.confirmDescription || "Confirme para aplicar esta ação em massa."
          )
        ),
        h(
          "div",
          { className: "nm-models-confirm-btns" },
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-confirm-cancel": "true",
              onClick: () => setPendingConfirm(null)
            },
            "Cancelar"
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "danger",
              "data-confirm-accept": pendingDef.id,
              onClick: () => executeBulkAction(pendingDef.id)
            },
            "Confirmar"
          )
        )
      ),
      // 3. Painel da lista de modelos (ativos primeiro; desativados ocultos ou ao final sem riscado)
      h(
        "section",
        { className: "nm-models-panel", "aria-label": "Lista de modelos" },
        h(
          "div",
          { className: "nm-models-row is-head", role: "row" },
          h("span", null, "Modelo"),
          h("span", null, "Grupo"),
          h("span", null, "30 dias"),
          h("span", null, "Latência"),
          h("span", null, "Estado"),
          h("span", { "aria-hidden": "true" }, "")
        ),
        props.loadingCatalog && props.models.length === 0 ? [0, 1, 2, 3, 4].map(
          (idx) => h(
            "div",
            { key: `skel-${idx}`, className: "nm-models-skel-row" },
            h("span", { className: "nm-skeleton", style: { height: "16px", width: "70%" } }),
            h("span", { className: "nm-skeleton", style: { height: "14px", width: "80%" } }),
            h("span", { className: "nm-skeleton", style: { height: "14px", width: "75%" } }),
            h("span", { className: "nm-skeleton", style: { height: "14px", width: "65%" } }),
            h("span", { className: "nm-skeleton", style: { height: "14px", width: "70%" } }),
            h("span", { className: "nm-skeleton", style: { height: "20px", width: "20px" } })
          )
        ) : prepared.visibleRows.length === 0 ? h(
          "div",
          { className: "nm-models-empty" },
          h(
            "span",
            null,
            props.models.length === 0 ? "Nenhum modelo carregado ainda." : prepared.disabledCount > 0 && !showDisabled ? "Nenhum modelo ativo corresponde ao filtro atual." : "Nenhum modelo encontrado para esta busca."
          ),
          h(
            "div",
            { style: { display: "flex", gap: "8px", flexWrap: "wrap", justifyContent: "center" } },
            (searchQuery.trim() !== "" || selectedGroup !== "all") && h(
              "button",
              {
                type: "button",
                className: "nm-btn",
                onClick: () => {
                  setSearchQuery("");
                  setSelectedGroup("all");
                }
              },
              "Limpar filtros"
            ),
            prepared.disabledCount > 0 && !showDisabled && h(
              "button",
              {
                type: "button",
                className: "nm-btn",
                onClick: () => setShowDisabled(true)
              },
              "Mostrar desativados"
            ),
            props.models.length === 0 && props.onPullModels && h(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "primary",
                onClick: () => {
                  var _a;
                  return void ((_a = props.onPullModels) == null ? void 0 : _a.call(props));
                }
              },
              "Atualizar catálogo"
            )
          )
        ) : prepared.visibleRows.map((row) => {
          var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j;
          const rowConfirm = pendingRowConfirm && pendingRowConfirm.modelId === row.id ? pendingRowConfirm : null;
          const spendLabel = formatModelSpend30dPtBr(row.spend30dUsd);
          const latencyLabel = formatModelLatencyP50PtBr(row.latencyP50Ms);
          const ledTone = row.status.tone === "ok" ? "ok" : row.status.tone === "warn" ? "warn" : row.status.tone === "danger" ? "danger" : void 0;
          return h(
            "div",
            {
              key: row.id,
              className: `nm-models-row nm-num${row.isDisabled ? " is-disabled" : ""}`,
              "data-model-row": row.id,
              "data-model-disabled": row.isDisabled ? "true" : "false",
              "data-model-state": row.status.state
            },
            // Coluna 1: BrandIcon + Modelo + linha secundária ("Usado por N agentes" / "Ainda não usado")
            h(
              "div",
              { className: "nm-models-name-wrap" },
              renderBrandIcon(React, {
                model: row.id,
                platform: row.groupLabel,
                hostIcons,
                size: 18
              }),
              h(
                "div",
                { className: "nm-models-name-col" },
                h(
                  "div",
                  { className: "nm-models-name-line" },
                  h("span", { className: "nm-models-name", title: row.id }, row.id),
                  row.accessMode === "vip" && !row.isDisabled && h("span", { className: "nm-pill", "data-tone": "warn" }, "VIP")
                ),
                h("span", { className: "nm-models-sub" }, row.usageSubtext)
              )
            ),
            // Coluna 2: Grupo
            h("span", { className: "nm-models-col-group nm-models-cell-muted", title: row.groupLabel }, row.groupLabel),
            // Coluna 3: Gasto 30 dias
            h("span", { className: "nm-models-col-spend" }, spendLabel),
            // Coluna 4: Latência p50
            h("span", { className: "nm-models-col-latency nm-models-cell-muted" }, latencyLabel),
            // Coluna 5: Estado (LED + rótulo)
            h(
              "span",
              {
                className: "nm-models-col-status nm-models-status",
                title: row.status.detail || row.status.label
              },
              h("i", { className: "nm-led", "data-tone": ledTone, "aria-hidden": "true" }),
              h("span", null, row.status.label)
            ),
            // Coluna 6: Ações diretas em ícone (Testar, Qualificar, Auto/VIP/Bloq., Ativar/Desativar)
            h(
              "div",
              { className: "nm-models-row-actions" },
              rowConfirm ? h(
                "div",
                { className: "nm-models-row-confirm", "data-row-confirm": row.id },
                h(
                  "span",
                  null,
                  rowConfirm.action === "block" ? "Bloquear?" : "Desativar?"
                ),
                h(
                  "button",
                  {
                    type: "button",
                    className: "nm-btn",
                    "data-row-confirm-cancel": "true",
                    onClick: () => setPendingRowConfirm(null)
                  },
                  "Cancelar"
                ),
                h(
                  "button",
                  {
                    type: "button",
                    className: "nm-btn",
                    "data-variant": "danger",
                    "data-row-confirm-accept": rowConfirm.action,
                    onClick: () => {
                      const act = rowConfirm.action;
                      setPendingRowConfirm(null);
                      if (act === "block") {
                        props.onSetModelAccessMode(row.id, "blocked");
                      } else {
                        props.onToggleModel(row.id);
                      }
                    }
                  },
                  "Confirmar"
                )
              ) : h(
                React.Fragment,
                null,
                renderIconAction(React, {
                  kind: "test",
                  "aria-label": ((_a = row.testRes) == null ? void 0 : _a.status) === "testing" ? "Testando modelo" : "Testar modelo",
                  title: ((_b = row.testRes) == null ? void 0 : _b.status) === "ok" && typeof row.testRes.latency === "number" ? `Testado (${row.testRes.latency} ms)` : ((_c = row.testRes) == null ? void 0 : _c.status) === "error" ? row.testRes.errorMsg || "Falha no teste" : "Testar modelo",
                  active: ((_d = row.testRes) == null ? void 0 : _d.status) === "ok",
                  busy: ((_e = row.testRes) == null ? void 0 : _e.status) === "testing",
                  hostUI: props.hostUI,
                  dataAttrs: { "data-row-action": "test", "data-model-id": row.id },
                  onClick: () => void props.onTestSingleModel(row.id)
                }),
                renderIconAction(React, {
                  kind: "qualify",
                  "aria-label": ((_f = row.qualRes) == null ? void 0 : _f.status) === "testing" ? "Qualificando modelo" : "Qualificar modelo",
                  title: ((_g = row.qualRes) == null ? void 0 : _g.status) === "approved" ? `Qualificado (${row.qualRes.score ?? 100} pts)` : ((_h = row.qualRes) == null ? void 0 : _h.status) === "rejected" ? row.qualRes.error || "Não qualificado" : "Qualificar para Tiers",
                  active: ((_i = row.qualRes) == null ? void 0 : _i.status) === "approved",
                  busy: ((_j = row.qualRes) == null ? void 0 : _j.status) === "testing",
                  hostUI: props.hostUI,
                  dataAttrs: { "data-row-action": "qualify", "data-model-id": row.id },
                  onClick: () => void props.onQualifySingleModel(row.id)
                }),
                renderIconActionGroup(React, `Modo de acesso de ${row.id}`, [
                  renderIconAction(React, {
                    kind: "auto",
                    "aria-label": "Modo Automático",
                    title: "Modo Automático",
                    active: row.accessMode === "auto",
                    hostUI: props.hostUI,
                    dataAttrs: { "data-row-mode": "auto", "data-model-id": row.id },
                    onClick: () => {
                      setPendingRowConfirm(null);
                      props.onSetModelAccessMode(row.id, "auto");
                    }
                  }),
                  renderIconAction(React, {
                    kind: "vip",
                    "aria-label": "Modo VIP",
                    title: "Modo VIP",
                    active: row.accessMode === "vip",
                    hostUI: props.hostUI,
                    dataAttrs: { "data-row-mode": "vip", "data-model-id": row.id },
                    onClick: () => {
                      setPendingRowConfirm(null);
                      props.onSetModelAccessMode(row.id, "vip");
                    }
                  }),
                  renderIconAction(React, {
                    kind: "block",
                    "aria-label": "Bloquear modelo",
                    title: "Bloquear modelo",
                    active: row.accessMode === "blocked",
                    destructive: true,
                    hostUI: props.hostUI,
                    dataAttrs: { "data-row-mode": "blocked", "data-model-id": row.id },
                    onClick: () => {
                      if (row.accessMode === "blocked") return;
                      setBulkMenuOpen(false);
                      setPendingRowConfirm({ modelId: row.id, action: "block" });
                    }
                  })
                ]),
                renderIconAction(React, {
                  kind: "power",
                  "aria-label": row.isDisabled ? "Ativar modelo" : "Desativar modelo",
                  title: row.isDisabled ? "Ativar modelo" : "Desativar modelo",
                  active: !row.isDisabled,
                  destructive: !row.isDisabled,
                  hostUI: props.hostUI,
                  dataAttrs: { "data-row-action": "toggle", "data-model-id": row.id },
                  onClick: () => {
                    setBulkMenuOpen(false);
                    if (row.isDisabled) {
                      props.onToggleModel(row.id);
                    } else {
                      setPendingRowConfirm({ modelId: row.id, action: "toggle" });
                    }
                  }
                })
              )
            ),
            // Resumo compacto para telas <= 760 px
            h(
              "div",
              { className: "nm-models-mobile-meta" },
              h("span", null, row.groupLabel),
              h("span", null, spendLabel),
              h("span", null, latencyLabel),
              h(
                "span",
                { className: "nm-models-status" },
                h("i", { className: "nm-led", "data-tone": ledTone, "aria-hidden": "true" }),
                h("span", null, row.status.label)
              )
            )
          );
        }),
        // Rodapé de desativados ocultos / exibidos ao final
        prepared.disabledCount > 0 && h(
          "div",
          { className: "nm-models-footer", "data-models-disabled-footer": "true" },
          h("span", { className: "nm-num" }, hiddenNotice.text),
          h(
            "button",
            {
              type: "button",
              className: "nm-models-linkbtn",
              "data-models-toggle-disabled": "true",
              onClick: () => setShowDisabled((v) => !v)
            },
            hiddenNotice.actionLabel
          )
        )
      ),
      telemetryNote && h("div", { className: "nm-models-source-note" }, telemetryNote)
    );
  };
}
function deriveGatewayHealth(input = {}) {
  const monitor = String(input.monitorHealth || "").trim().toLowerCase();
  const router = input.routerHealth;
  const prof = input.profileStatus;
  const dash = input.dashboardStatus;
  const modelsCount = Number(input.modelsCount || 0);
  if (monitor === "critical" || monitor === "down" || monitor === "outage") {
    return { state: "down", label: "Fora do ar", tone: "danger", title: "Monitor de canais em estado crítico" };
  }
  if (router && router.ok === false && prof !== "live" && dash !== "live") {
    return { state: "down", label: "Fora do ar", tone: "danger", title: "Roteador local indisponível" };
  }
  if (prof === "error" && dash === "error" || input.hasError && prof !== "live" && dash !== "live" && modelsCount === 0) {
    return { state: "down", label: "Fora do ar", tone: "danger", title: "Gateway sem resposta" };
  }
  if (monitor === "warning" || monitor === "degraded" || router && typeof router.openCircuits === "number" && router.openCircuits > 0 || prof === "stale" || dash === "stale" || prof === "error" || dash === "error" || input.hasError) {
    return { state: "degraded", label: "Instável", tone: "warn", title: "Alguns canais ou dados estão degradados" };
  }
  if (monitor === "healthy" || monitor === "ok" || (router == null ? void 0 : router.ok) === true || prof === "live" || dash === "live" || modelsCount > 0) {
    return { state: "ok", label: "Gateway no ar", tone: "ok", title: "Gateway operacional" };
  }
  return { state: "checking", label: "Verificando", tone: "neutral", title: "Consultando estado do gateway" };
}
function renderGatewayHealthPill(React, health) {
  const h = React.createElement;
  return h(
    "span",
    {
      className: "nm-health-pill",
      "data-health": health.state,
      "data-tone": health.tone,
      title: health.title || health.label
    },
    h("i", { className: "nm-led", "data-tone": health.tone, "aria-hidden": "true" }),
    h("span", null, health.label)
  );
}
function renderAppShell(React, props) {
  var _a, _b;
  const h = React.createElement;
  const HostPanelHeader = (_a = props.hostUI) == null ? void 0 : _a.PanelHeader;
  const HostTabs = (_b = props.hostUI) == null ? void 0 : _b.Tabs;
  const tabVariant = props.tabVariant ?? "segmented";
  const useHostTabs = typeof HostTabs === "function" && props.tabsStyle !== "v3";
  const tabsItems = props.tabs.map((t) => ({
    value: t.id,
    label: t.count !== void 0 && t.count !== null && t.count !== "" ? `${t.label} (${t.count})` : t.label,
    disabled: t.disabled
  }));
  const navigationNode = useHostTabs ? h(HostTabs, {
    value: props.activeTab,
    items: tabsItems,
    label: props.navLabel ?? props.title,
    onValueChange: props.onTabChange,
    variant: tabVariant
  }) : h(
    "nav",
    {
      className: "nm-tabs",
      role: "tablist",
      "aria-label": props.navLabel ?? props.title,
      "data-variant": tabVariant
    },
    props.tabs.map((tab) => {
      const active = props.activeTab === tab.id;
      const hasCount = tab.count !== void 0 && tab.count !== null && tab.count !== "";
      return h(
        "button",
        {
          key: tab.id,
          type: "button",
          role: "tab",
          "aria-selected": active ? "true" : "false",
          className: "nm-tab",
          "data-active": active ? "true" : "false",
          disabled: Boolean(tab.disabled),
          onClick: () => props.onTabChange(tab.id)
        },
        tab.label,
        hasCount ? h("span", { className: "nm-tab-count nm-num" }, String(tab.count)) : null
      );
    })
  );
  const titleNode = h(
    "span",
    { className: "nm-brand" },
    props.icon ? h("span", { className: "nm-brand-mark", "aria-hidden": "true" }, props.icon) : null,
    h("span", { className: "nm-shell-title" }, props.title),
    props.statusBadge ?? null
  );
  const headerNode = typeof HostPanelHeader === "function" ? h(HostPanelHeader, {
    title: titleNode,
    actions: props.actions,
    variant: props.headerVariant ?? "default"
  }) : h(
    "header",
    { className: "nm-shell-header nm-top", "data-shell-mode": "fallback" },
    h(
      "div",
      { className: "nm-brand" },
      props.icon ? h("span", { className: "nm-brand-mark", "aria-hidden": "true" }, props.icon) : null,
      h("h1", { className: "nm-shell-title" }, props.title),
      props.statusBadge ?? null
    ),
    props.actions ? h("div", { className: "nm-shell-actions" }, props.actions) : null
  );
  const navWrapNode = useHostTabs ? h("div", { className: "nm-shell-nav-wrap" }, navigationNode) : navigationNode;
  return h(
    "div",
    {
      className: "nm-shell",
      "data-host-ui-header": typeof HostPanelHeader === "function" ? "true" : "false",
      "data-host-ui-tabs": useHostTabs ? "true" : "false"
    },
    headerNode,
    navWrapNode,
    props.banner ?? null,
    h("div", { className: "nm-shell-body" }, props.children)
  );
}
function renderStatusBorder(React, props) {
  const h = React.createElement;
  return h(
    "div",
    {
      className: "nm-status-border",
      "data-status": props.status,
      "data-pulse": props.pulse ? "true" : "false",
      role: props.ariaLabel ? "region" : void 0,
      "aria-label": props.ariaLabel,
      style: props.padding ? { padding: props.padding } : void 0
    },
    props.children
  );
}
function renderMetricChip(React, props) {
  const h = React.createElement;
  const kind = props.kind ?? "custom";
  const tone = props.tone ?? "neutral";
  return h(
    "span",
    {
      className: "nm-metric-chip",
      "data-kind": kind,
      "data-tone": tone,
      title: props.title ?? `${props.label}: ${props.value}`
    },
    h("span", { className: "nm-metric-chip-label" }, props.label),
    h("span", { className: "nm-metric-chip-val" }, props.value)
  );
}
function toneToStrokeVar(tone = "accent") {
  switch (tone) {
    case "ok":
      return "var(--nm-ok)";
    case "warn":
      return "var(--nm-warn)";
    case "danger":
      return "var(--nm-danger)";
    case "info":
      return "var(--nm-info)";
    default:
      return "var(--nm-primary)";
  }
}
function renderSparkline(React, props) {
  const h = React.createElement;
  const width = Math.max(40, props.width ?? 112);
  const height = Math.max(16, props.height ?? 28);
  const pad = 2;
  const clean = (props.values || []).filter((v) => typeof v === "number" && Number.isFinite(v));
  const stroke = toneToStrokeVar(props.tone);
  if (clean.length === 0) {
    return h(
      "svg",
      {
        className: "nm-sparkline",
        viewBox: `0 0 ${width} ${height}`,
        width,
        height,
        role: "img",
        "aria-label": props.ariaLabel ?? "Sem dados"
      },
      h("line", {
        x1: pad,
        y1: height / 2,
        x2: width - pad,
        y2: height / 2,
        stroke: "var(--nm-border-strong)",
        strokeWidth: 1.25,
        strokeDasharray: "3 3"
      })
    );
  }
  const min = Math.min(...clean);
  const max = Math.max(...clean);
  const span = max - min || 1;
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;
  const coords = clean.map((v, i) => {
    const x = clean.length === 1 ? width / 2 : pad + i / (clean.length - 1) * innerW;
    const y = pad + (1 - (v - min) / span) * innerH;
    return [Number(x.toFixed(2)), Number(y.toFixed(2))];
  });
  const linePath = coords.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x} ${y}`).join(" ");
  const last = coords[coords.length - 1];
  const first = coords[0];
  const areaPath = coords.length > 1 ? `${linePath} L${last[0]} ${height - pad} L${first[0]} ${height - pad} Z` : "";
  return h(
    "svg",
    {
      className: "nm-sparkline",
      viewBox: `0 0 ${width} ${height}`,
      width,
      height,
      role: "img",
      "aria-label": props.ariaLabel ?? "Tendência"
    },
    areaPath && h("path", {
      d: areaPath,
      fill: stroke,
      fillOpacity: 0.14
    }),
    coords.length > 1 && h("path", {
      d: linePath,
      fill: "none",
      stroke,
      strokeWidth: 1.75,
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }),
    h("circle", {
      cx: last[0],
      cy: last[1],
      r: 2.3,
      fill: stroke
    })
  );
}
let areaChartSeq = 0;
function renderAreaChart(React, props) {
  const h = React.createElement;
  const width = Math.max(120, props.width ?? 360);
  const height = Math.max(64, props.height ?? 110);
  const padX = 6;
  const padY = 8;
  const clean = (props.points || []).filter(
    (p) => p && typeof p.value === "number" && Number.isFinite(p.value)
  );
  const stroke = toneToStrokeVar(props.tone);
  const fmt = props.formatValue ?? ((v) => String(v));
  if (clean.length === 0) {
    return h(
      "div",
      { className: "nm-area-chart", "data-empty": "true" },
      h("div", { className: "nm-kpi-sub" }, "Sem pontos para exibir.")
    );
  }
  const values = clean.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;
  const coords = clean.map((p, i) => {
    const x = clean.length === 1 ? width / 2 : padX + i / (clean.length - 1) * innerW;
    const y = padY + (1 - (p.value - min) / span) * innerH;
    return [Number(x.toFixed(2)), Number(y.toFixed(2)), p];
  });
  const linePath = coords.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x} ${y}`).join(" ");
  const first = coords[0];
  const last = coords[coords.length - 1];
  const areaPath = coords.length > 1 ? `${linePath} L${last[0]} ${height - padY} L${first[0]} ${height - padY} Z` : "";
  const areaGradId = `nm-area-grad-${++areaChartSeq}`;
  return h(
    "div",
    { className: "nm-area-chart" },
    h(
      "svg",
      {
        className: "nm-area-chart-svg",
        viewBox: `0 0 ${width} ${height}`,
        role: "img",
        "aria-label": props.ariaLabel ?? "Gráfico de área"
      },
      h(
        "defs",
        null,
        h(
          "linearGradient",
          { id: areaGradId, x1: "0", y1: "0", x2: "0", y2: "1" },
          h("stop", { offset: "0%", style: { stopColor: stroke, stopOpacity: 0.24 } }),
          h("stop", { offset: "100%", style: { stopColor: stroke, stopOpacity: 0 } })
        )
      ),
      // Linhas de grade sutis (topo, meio, base)
      [0, 0.5, 1].map(
        (ratio, idx) => h("line", {
          key: idx,
          x1: padX,
          y1: Number((padY + ratio * innerH).toFixed(2)),
          x2: width - padX,
          y2: Number((padY + ratio * innerH).toFixed(2)),
          stroke: "var(--nm-border)",
          style: { strokeWidth: 1 }
        })
      ),
      areaPath && h("path", {
        d: areaPath,
        fill: `url(#${areaGradId})`
      }),
      coords.length > 1 && h("path", {
        d: linePath,
        fill: "none",
        stroke,
        style: {
          strokeWidth: 2,
          strokeLinecap: "round",
          strokeLinejoin: "round"
        }
      }),
      coords.map(
        ([x, y, pt], idx) => h("circle", {
          key: `${pt.label}-${idx}`,
          cx: x,
          cy: y,
          r: idx === coords.length - 1 ? 3.5 : 2,
          fill: idx === coords.length - 1 ? "var(--nm-card-bg, var(--bg-panel, Canvas))" : stroke,
          stroke: idx === coords.length - 1 ? stroke : void 0,
          style: idx === coords.length - 1 ? { strokeWidth: 2 } : void 0
        })
      )
    ),
    h(
      "div",
      { className: "nm-area-chart-axis" },
      h("span", null, clean[0].label),
      h("span", null, `mín ${fmt(min)} · máx ${fmt(max)}`),
      h("span", null, clean[clean.length - 1].label)
    )
  );
}
function renderBarList(React, props) {
  const h = React.createElement;
  const items = props.items || [];
  if (items.length === 0) {
    return h(
      "div",
      { className: "nm-bar-list", "data-empty": "true" },
      h("div", { className: "nm-kpi-sub" }, "Sem itens para listar.")
    );
  }
  const computedMax = Math.max(
    props.maxValue ?? 0,
    ...items.map((it) => Number.isFinite(it.value) ? it.value : 0),
    1
  );
  return h(
    "div",
    {
      className: "nm-bar-list",
      role: "list",
      "aria-label": props.ariaLabel ?? "Lista de barras"
    },
    items.map((item, idx) => {
      const pct = Math.max(0, Math.min(100, Math.max(0, item.value) / computedMax * 100));
      const fill = toneToStrokeVar(item.tone);
      return h(
        "div",
        {
          key: item.id ?? `${item.label}-${idx}`,
          className: "nm-bar-list-item",
          role: "listitem"
        },
        h(
          "div",
          { className: "nm-bar-list-head" },
          h("span", { className: "nm-bar-list-label" }, item.label),
          h("span", { className: "nm-bar-list-val" }, item.valueLabel ?? String(item.value))
        ),
        h(
          "svg",
          {
            viewBox: "0 0 100 6",
            width: "100%",
            height: 6,
            preserveAspectRatio: "none",
            "aria-hidden": "true"
          },
          h("rect", {
            x: 0,
            y: 0,
            width: 100,
            height: 6,
            rx: 3,
            fill: "var(--nm-surface)"
          }),
          h("rect", {
            x: 0,
            y: 0,
            width: Number(pct.toFixed(2)),
            height: 6,
            rx: 3,
            fill
          })
        )
      );
    })
  );
}
function renderKpiTile(React, props) {
  const h = React.createElement;
  const className = props.status ? "ui-card nm-kpi-tile nm-status-border" : "ui-card nm-kpi-tile";
  return h(
    "div",
    {
      className,
      "data-status": props.status
    },
    h(
      "div",
      { className: "nm-kpi-head" },
      h("span", { className: "nm-kpi-label" }, props.label),
      props.delta && h(
        "span",
        {
          className: "nm-kpi-delta",
          "data-tone": props.deltaTone ?? "neutral"
        },
        props.delta
      )
    ),
    h(
      "div",
      { className: "nm-kpi-val-row" },
      h("div", { className: "nm-kpi-val" }, props.value),
      props.sparkline ? renderSparkline(React, props.sparkline) : null
    ),
    props.subtitle ? h("div", { className: "nm-kpi-sub" }, props.subtitle) : null,
    props.dataAge ? renderDataAge(React, { ...props.dataAge, hostUI: props.hostUI }) : null
  );
}
function renderEmptyState(React, props) {
  var _a;
  const h = React.createElement;
  const HostEmptyState = (_a = props.hostUI) == null ? void 0 : _a.EmptyState;
  if (typeof HostEmptyState === "function") {
    return h(HostEmptyState, {
      icon: props.icon,
      title: props.title,
      description: props.description,
      action: props.action,
      level: props.level ?? 3
    });
  }
  const HeadingTag = props.level === 4 ? "h4" : "h3";
  return h(
    "div",
    { className: "nm-empty-state", role: "status" },
    props.icon ? h("div", { className: "nm-empty-icon", "aria-hidden": "true" }, props.icon) : null,
    h(HeadingTag, { className: "nm-empty-title" }, props.title),
    props.description ? h("p", { className: "nm-empty-desc" }, props.description) : null,
    props.action ? h("div", null, props.action) : null
  );
}
function renderSkeleton(React, props = {}) {
  const h = React.createElement;
  const count = Math.max(1, Math.floor(props.count ?? 1));
  const width = props.width ?? "100%";
  const height = props.height ?? 14;
  const borderRadius = props.radius ?? 8;
  const makeLine = (idx) => h("span", {
    key: idx,
    className: "nm-skeleton",
    "aria-hidden": "true",
    style: {
      width: typeof width === "number" ? `${width}px` : width,
      height: typeof height === "number" ? `${height}px` : height,
      borderRadius: typeof borderRadius === "number" ? `${borderRadius}px` : borderRadius
    }
  });
  if (count === 1) {
    return h(
      "span",
      {
        className: "nm-skeleton",
        role: "status",
        "aria-label": props.ariaLabel ?? "Carregando",
        style: {
          width: typeof width === "number" ? `${width}px` : width,
          height: typeof height === "number" ? `${height}px` : height,
          borderRadius: typeof borderRadius === "number" ? `${borderRadius}px` : borderRadius
        }
      }
    );
  }
  return h(
    "div",
    {
      role: "status",
      "aria-label": props.ariaLabel ?? "Carregando",
      style: {
        display: "flex",
        flexDirection: "column",
        gap: `${props.gap ?? 8}px`,
        width: "100%"
      }
    },
    Array.from({ length: count }, (_, idx) => makeLine(idx))
  );
}
const DEV_SHOWCASE_STORAGE_KEY = "nexusmind_dev_showcase";
function isDevShowcaseEnabled(win) {
  var _a, _b, _c, _d;
  const target = win ?? (typeof window !== "undefined" ? window : null);
  if (!target) return false;
  try {
    const search = String(((_a = target.location) == null ? void 0 : _a.search) || "");
    const hash = String(((_b = target.location) == null ? void 0 : _b.hash) || "");
    if (/(?:^|[?&])dev(?:=1|=true|&|$)/i.test(search)) return true;
    if (/(?:[?&]|#.*(?:[?&]|\/))dev(?:=1|=true|&|$)/i.test(hash)) return true;
  } catch {
  }
  try {
    if (((_d = (_c = target.localStorage) == null ? void 0 : _c.getItem) == null ? void 0 : _d.call(_c, DEV_SHOWCASE_STORAGE_KEY)) === "1") return true;
  } catch {
  }
  return false;
}
const EXAMPLE_SPARKLINE_SERIES = Object.freeze([180, 210, 195, 160, 172, 154, 148]);
const EXAMPLE_AREA_POINTS = Object.freeze([
  { label: "Ex. T-5", value: 42 },
  { label: "Ex. T-4", value: 58 },
  { label: "Ex. T-3", value: 51 },
  { label: "Ex. T-2", value: 74 },
  { label: "Ex. T-1", value: 68 },
  { label: "Ex. T0", value: 82 }
]);
const EXAMPLE_BAR_ITEMS = Object.freeze([
  { id: "ex-1", label: "Modelo Exemplo A (ilustrativo)", value: 86, valueLabel: "86% (exemplo)", tone: "ok" },
  { id: "ex-2", label: "Modelo Exemplo B (ilustrativo)", value: 64, valueLabel: "64% (exemplo)", tone: "accent" },
  { id: "ex-3", label: "Modelo Exemplo C (ilustrativo)", value: 38, valueLabel: "38% (exemplo)", tone: "warn" }
]);
function createDevShowcaseTabComponent(React) {
  const h = React.createElement;
  return function DevShowcaseTab(props) {
    const [demoAgeState, setDemoAgeState] = React.useState("live");
    const [demoStatus, setDemoStatus] = React.useState("ok");
    const [showSkeleton, setShowSkeleton] = React.useState(false);
    const nowMs = props.nowMs ?? Date.now();
    const ageOffsetMs = demoAgeState === "live" ? 12e3 : demoAgeState === "stale" ? 9 * 6e4 : 45 * 6e4;
    const sampleTimestamp = nowMs - ageOffsetMs;
    const hostNames = getAvailableHostUINames(props.hostUI ?? null);
    return h(
      "div",
      { className: "nm-shell-body", "data-dev-showcase": "true" },
      // Banner explícito de dados de exemplo
      h(
        "div",
        { className: "nm-showcase-banner", role: "note" },
        h(
          "div",
          null,
          h("strong", null, "Vitrine Dev (Design System Nativo Buzz 1.0.14) — "),
          h(
            "span",
            null,
            "Todos os valores abaixo são dados de exemplo ilustrativos para validação visual; nenhuma métrica real de conta ou gateway é exibida aqui."
          )
        ),
        h(
          "div",
          { style: { display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" } },
          ["live", "stale", "error"].map(
            (st) => h(
              "button",
              {
                key: st,
                type: "button",
                className: "nm-btn",
                "data-variant": demoAgeState === st ? "primary" : void 0,
                onClick: () => setDemoAgeState(st)
              },
              `DataAge: ${st}`
            )
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": showSkeleton ? "soft" : void 0,
              onClick: () => setShowSkeleton((v) => !v)
            },
            showSkeleton ? "Mostrar conteúdo" : "Simular Skeleton"
          )
        )
      ),
      // 1. KpiTiles + Sparkline + DataAge (Exemplo)
      showSkeleton ? h(
        "div",
        { className: "nm-kpi-grid" },
        [0, 1, 2].map(
          (idx) => h(
            "div",
            { key: idx, className: "ui-card-pad" },
            renderSkeleton(React, { count: 3, height: 14, gap: 10 })
          )
        )
      ) : h(
        "div",
        { className: "nm-kpi-grid" },
        renderKpiTile(React, {
          label: "EXEMPLO · LATÊNCIA P50",
          value: "148 ms",
          delta: "-12% (ex.)",
          deltaTone: "ok",
          subtitle: "Dado ilustrativo de demonstração",
          sparkline: { values: EXAMPLE_SPARKLINE_SERIES, tone: "ok", ariaLabel: "Sparkline de exemplo" },
          dataAge: { source: "exemplo", updatedAt: sampleTimestamp, state: demoAgeState, nowMs },
          status: "ok",
          hostUI: props.hostUI
        }),
        renderKpiTile(React, {
          label: "EXEMPLO · TAXA DE SUCESSO",
          value: "98.4%",
          delta: "estável (ex.)",
          deltaTone: "info",
          subtitle: "Dado ilustrativo de demonstração",
          sparkline: { values: [96, 97, 98, 97.5, 98.4], tone: "info", ariaLabel: "Sparkline de exemplo" },
          dataAge: { source: "exemplo", updatedAt: sampleTimestamp, state: demoAgeState, nowMs },
          status: "degraded",
          hostUI: props.hostUI
        }),
        renderKpiTile(React, {
          label: "EXEMPLO · CUSTO ESTIMADO",
          value: "$0.0042",
          delta: "amostra",
          deltaTone: "warn",
          subtitle: "Dado ilustrativo de demonstração",
          sparkline: { values: [50, 48, 45, 44, 42], tone: "accent", ariaLabel: "Sparkline de exemplo" },
          dataAge: { source: "exemplo", updatedAt: sampleTimestamp, state: demoAgeState, nowMs },
          status: "failover",
          hostUI: props.hostUI
        })
      ),
      // 2. MetricChips + StatusBorder (Hermes LED)
      h(
        "div",
        { className: "nm-showcase-grid" },
        renderStatusBorder(React, {
          status: demoStatus,
          pulse: demoStatus === "failover",
          padding: "14px 16px",
          ariaLabel: "Exemplo StatusBorder",
          children: h(
            "div",
            { style: { display: "flex", flexDirection: "column", gap: "10px" } },
            h(
              "div",
              { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" } },
              h("span", { className: "nm-kpi-label" }, `EXEMPLO · STATUSBORDER (${demoStatus})`),
              h(
                "div",
                { style: { display: "flex", gap: "4px", flexWrap: "wrap" } },
                ["ok", "degraded", "failover", "idle"].map(
                  (st) => h(
                    "button",
                    {
                      key: st,
                      type: "button",
                      className: "nm-seg-btn",
                      "data-active": demoStatus === st ? "true" : "false",
                      onClick: () => setDemoStatus(st)
                    },
                    st
                  )
                )
              )
            ),
            h(
              "div",
              { style: { display: "flex", gap: "6px", flexWrap: "wrap" } },
              renderMetricChip(React, { kind: "latency", label: "Latência (ex.)", value: "148ms", tone: "ok" }),
              renderMetricChip(React, { kind: "success", label: "Sucesso (ex.)", value: "98.4%", tone: "info" }),
              renderMetricChip(React, { kind: "cost", label: "Custo (ex.)", value: "$0.004", tone: "warn" }),
              renderMetricChip(React, { kind: "custom", label: "Fallback (ex.)", value: "1 hop", tone: "danger" })
            ),
            renderDataAge(React, {
              source: "vitrine-exemplo",
              updatedAt: sampleTimestamp,
              state: demoAgeState,
              nowMs,
              hostUI: props.hostUI
            })
          )
        }),
        // 3. AreaChart SVG puro
        h(
          "div",
          { className: "ui-card-pad", style: { display: "flex", flexDirection: "column", gap: "10px" } },
          h("span", { className: "nm-kpi-label" }, "EXEMPLO · AREACHART (SVG PURO)"),
          renderAreaChart(React, {
            points: EXAMPLE_AREA_POINTS,
            tone: "accent",
            formatValue: (v) => `${v} (ex.)`,
            ariaLabel: "Gráfico de área de exemplo"
          })
        ),
        // 4. BarList SVG puro
        h(
          "div",
          { className: "ui-card-pad", style: { display: "flex", flexDirection: "column", gap: "10px" } },
          h("span", { className: "nm-kpi-label" }, "EXEMPLO · BARLIST (SVG PURO)"),
          renderBarList(React, {
            items: EXAMPLE_BAR_ITEMS,
            maxValue: 100,
            ariaLabel: "Lista de barras de exemplo"
          })
        )
      ),
      // 5. EmptyState + Inventário real de ctx.ui
      h(
        "div",
        { className: "nm-showcase-grid" },
        renderEmptyState(React, {
          title: "Exemplo de EmptyState",
          description: "Quando ctx.ui.EmptyState existir no host, delega automaticamente; senão usa este fallback nativo.",
          action: h(
            "button",
            { type: "button", className: "nm-btn", "data-variant": "soft", onClick: () => setDemoStatus("ok") },
            "Ação de exemplo"
          ),
          hostUI: props.hostUI
        }),
        h(
          "div",
          { className: "ui-card-pad", style: { display: "flex", flexDirection: "column", gap: "8px", fontSize: "12px" } },
          h("span", { className: "nm-kpi-label" }, "AUDITORIA RUNTIME · CTX.UI"),
          h(
            "div",
            { className: "nm-kpi-sub" },
            `Pacote @buzz/author: ${HOST_UI_AUDIT.packageVersion} · ctx.ui em runtime: ${hostNames.length > 0 ? hostNames.join(", ") : "ausente (usando fallback nativo)"}`
          ),
          h(
            "div",
            { className: "nm-kpi-sub" },
            `Design System no pacote (${HOST_UI_AUDIT.existsInBuzzAuthorDesignSystem.length}): PanelHeader, Tabs, EmptyState, Button, InlineChip, Tooltip...`
          )
        )
      )
    );
  };
}
const USAGE_TAB_CSS = `
[data-usage-tab="true"] {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-bottom: 36px;
  font-family: inherit;
  min-width: 0;
}

.ut-meta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

.ut-meta-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.ut-dot {
  width: 7px;
  height: 7px;
  border-radius: 9999px;
  flex-shrink: 0;
  display: inline-block;
  background: var(--nm-muted);
}

.ut-dot[data-tone="ok"] { background: var(--nm-ok); }
.ut-dot[data-tone="warn"] { background: var(--nm-warn); }
.ut-dot[data-tone="danger"] { background: var(--nm-danger); }

.ut-summary {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: 16px;
  overflow: hidden;
  min-width: 0;
}

.ut-summary-hero {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 18px 20px 14px;
  border-bottom: 1px solid var(--nm-border);
}

.ut-summary-kicker {
  font-size: 12.5px;
  color: var(--nm-fg-secondary);
  font-weight: 500;
}

.ut-summary-cost {
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.1;
  color: var(--nm-fg);
  font-variant-numeric: tabular-nums;
  margin-top: 4px;
}

.ut-summary-sub {
  font-size: 12.5px;
  color: var(--nm-muted);
  margin-top: 4px;
  font-variant-numeric: tabular-nums;
}

.ut-summary-strip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.ut-strip-cell {
  padding: 14px 20px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  border-right: 1px solid var(--nm-border);
}

.ut-strip-cell:last-child {
  border-right: none;
}

.ut-strip-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--nm-muted);
}

.ut-strip-val {
  font-size: 19px;
  font-weight: 650;
  letter-spacing: -0.02em;
  color: var(--nm-fg);
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}

.ut-strip-sub {
  font-size: 11.5px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

.ut-grid2 {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 14px;
  min-width: 0;
}

.ut-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.ut-section-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--nm-fg);
}

@media (max-width: 760px) {
  .ut-grid2 {
    grid-template-columns: 1fr;
  }
  .ut-summary-strip {
    grid-template-columns: 1fr;
  }
  .ut-strip-cell {
    border-right: none;
    border-bottom: 1px solid var(--nm-border);
    padding: 12px 16px;
  }
  .ut-strip-cell:last-child {
    border-bottom: none;
  }
}
`;
const USAGE_PERIOD_OPTIONS = [
  { id: "today", label: "Hoje" },
  { id: "7d", label: "7 d" },
  { id: "30d", label: "30 d" }
];
function pad2(n) {
  return n < 10 ? `0${n}` : String(n);
}
function formatYmdLocal(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function resolveLocalTimezone() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && typeof tz === "string") return tz;
  } catch {
  }
  return "UTC";
}
function resolveUsagePeriodRange(period, now = /* @__PURE__ */ new Date(), timezone = resolveLocalTimezone()) {
  const end = new Date(now.getTime());
  const start = new Date(now.getTime());
  let granularity = "day";
  if (period === "today") {
    granularity = "hour";
  } else if (period === "7d") {
    start.setDate(start.getDate() - 6);
    granularity = "day";
  } else {
    start.setDate(start.getDate() - 29);
    granularity = "day";
  }
  return {
    period,
    start_date: formatYmdLocal(start),
    end_date: formatYmdLocal(end),
    granularity,
    timezone
  };
}
function formatUsageNumber(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  return Math.round(value).toLocaleString("pt-BR");
}
function formatUsageTokens(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1e9) {
    return `${sign}${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(abs / 1e9)}B`;
  }
  if (abs >= 1e6) {
    return `${sign}${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(abs / 1e6)}M`;
  }
  if (abs >= 1e3) {
    return `${sign}${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(abs / 1e3)}k`;
  }
  return formatUsageNumber(value);
}
function formatUsageCostUsd(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  const digits = abs > 0 && abs < 0.01 ? 4 : 2;
  const formatted = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(abs);
  return value < 0 ? `-US$ ${formatted}` : `US$ ${formatted}`;
}
function formatUsageDurationMs(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return "—";
  if (value >= 1e3) {
    const formatted = new Intl.NumberFormat("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value / 1e3);
    return `${formatted} s`;
  }
  return `${Math.round(value)} ms`;
}
function formatUsageDateTimeShort(iso) {
  if (!iso) return "—";
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "—";
  try {
    return new Date(ms).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return iso.slice(0, 16).replace("T", " ");
  }
}
const PT_BR_MONTHS_SHORT = [
  "jan.",
  "fev.",
  "mar.",
  "abr.",
  "mai.",
  "jun.",
  "jul.",
  "ago.",
  "set.",
  "out.",
  "nov.",
  "dez."
];
function parseYmdParts(ymd) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymd || "").trim());
  if (!m) return null;
  return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
}
function formatUsagePeriodLabelPtBr(startDate, endDate) {
  const s = parseYmdParts(startDate);
  const e = parseYmdParts(endDate);
  if (!s || !e) {
    if (startDate && endDate && startDate === endDate) return startDate;
    return `${startDate} a ${endDate}`;
  }
  const sMonth = PT_BR_MONTHS_SHORT[s.month - 1] || String(s.month);
  const eMonth = PT_BR_MONTHS_SHORT[e.month - 1] || String(e.month);
  if (s.year === e.year && s.month === e.month && s.day === e.day) {
    return `${s.day} de ${sMonth}`;
  }
  if (s.year === e.year && s.month === e.month) {
    return `${s.day} a ${e.day} de ${eMonth}`;
  }
  if (s.year === e.year) {
    return `${s.day} de ${sMonth} a ${e.day} de ${eMonth}`;
  }
  return `${s.day} de ${sMonth} de ${s.year} a ${e.day} de ${eMonth} de ${e.year}`;
}
function formatUsageErrorTag(state) {
  var _a, _b, _c, _d;
  if (!state || state.status !== "error") return null;
  if (isMcpUnauthorizedError((_a = state.error) == null ? void 0 : _a.http_status, (_b = state.error) == null ? void 0 : _b.message)) {
    return MCP_SESSION_EXPIRED_MESSAGE;
  }
  if ((_c = state.error) == null ? void 0 : _c.http_status) {
    return `erro: ${state.error.http_status}`;
  }
  return `erro: ${((_d = state.error) == null ? void 0 : _d.message) || "indisponível"}`;
}
function mapResourceStateToDataAge(state) {
  if (!state) return "stale";
  if (state.status === "live" || state.status === "empty") return "live";
  if (state.status === "stale") return "stale";
  return "error";
}
function groupUsageErrorsByStatus(items) {
  if (!Array.isArray(items) || items.length === 0) return [];
  const map = /* @__PURE__ */ new Map();
  for (const item of items) {
    const code = typeof (item == null ? void 0 : item.status_code) === "number" && Number.isFinite(item.status_code) ? item.status_code : 0;
    let bucket = map.get(code);
    if (!bucket) {
      bucket = {
        status_code: code,
        count: 0,
        categories: {},
        latest_at: null,
        sample_message: null
      };
      map.set(code, bucket);
    }
    bucket.count += 1;
    const category = ((item == null ? void 0 : item.category) || (item == null ? void 0 : item.error_type) || (item == null ? void 0 : item.error_phase) || "outro").trim() || "outro";
    bucket.categories[category] = (bucket.categories[category] || 0) + 1;
    if ((item == null ? void 0 : item.created_at) && (!bucket.latest_at || item.created_at > bucket.latest_at)) {
      bucket.latest_at = item.created_at;
    }
    if (!bucket.sample_message && (item == null ? void 0 : item.message) && item.message.trim()) {
      bucket.sample_message = item.message.trim();
    }
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count || b.status_code - a.status_code);
}
function mergeApiKeysWithUsage(keys, usageStats) {
  if (!Array.isArray(keys) || keys.length === 0) return [];
  const statsMap = usageStats && typeof usageStats === "object" ? usageStats : null;
  return keys.map((key) => {
    var _a;
    const stat = statsMap ? statsMap[String(key.id)] : void 0;
    const todayCost = stat && typeof stat.today_actual_cost === "number" && Number.isFinite(stat.today_actual_cost) ? stat.today_actual_cost : null;
    const totalCost = stat && typeof stat.total_actual_cost === "number" && Number.isFinite(stat.total_actual_cost) ? stat.total_actual_cost : null;
    const quota = typeof key.quota === "number" && Number.isFinite(key.quota) ? key.quota : null;
    const quotaUsed = typeof key.quota_used === "number" && Number.isFinite(key.quota_used) ? key.quota_used : null;
    return {
      id: key.id,
      name: key.name || `Chave #${key.id}`,
      status: key.status || "unknown",
      group_name: ((_a = key.group) == null ? void 0 : _a.name) || null,
      today_cost: todayCost,
      total_cost: totalCost,
      quota,
      quota_used: quotaUsed,
      last_used_at: key.last_used_at || null
    };
  }).sort((a, b) => {
    const costA = a.total_cost ?? -1;
    const costB = b.total_cost ?? -1;
    if (costB !== costA) return costB - costA;
    const todayA = a.today_cost ?? -1;
    const todayB = b.today_cost ?? -1;
    if (todayB !== todayA) return todayB - todayA;
    return a.name.localeCompare(b.name);
  });
}
function extractTrendPoints(bundle) {
  var _a, _b, _c;
  if (!bundle) return [];
  const fromSnapshot = (_a = bundle.snapshot.data) == null ? void 0 : _a.trend;
  if (Array.isArray(fromSnapshot) && fromSnapshot.length > 0) return fromSnapshot;
  const fromFallback = (_c = (_b = bundle.trendFallback) == null ? void 0 : _b.data) == null ? void 0 : _c.trend;
  if (Array.isArray(fromFallback) && fromFallback.length > 0) return fromFallback;
  return [];
}
function extractModelStats(bundle) {
  var _a;
  const models = (_a = bundle == null ? void 0 : bundle.snapshot.data) == null ? void 0 : _a.models;
  if (!Array.isArray(models) || models.length === 0) return [];
  return [...models].sort((a, b) => (b.actual_cost || 0) - (a.actual_cost || 0) || (b.requests || 0) - (a.requests || 0));
}
function formatTrendAxisLabel(rawDate, granularity) {
  if (!rawDate) return "";
  if (granularity === "hour") {
    const match = rawDate.match(/(\d{2}:\d{2})/);
    if (match) return match[1];
    return rawDate.slice(-5);
  }
  const dayMatch = rawDate.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (dayMatch) return `${dayMatch[3]}/${dayMatch[2]}`;
  return rawDate;
}
function toneForHttpStatus(code) {
  if (code >= 500) return "danger";
  if (code === 429) return "warn";
  if (code >= 400) return "warn";
  return "info";
}
function toneForKeyStatus(status) {
  const norm = status.toLowerCase();
  if (norm === "active") return "ok";
  if (norm === "inactive" || norm === "disabled") return "warn";
  if (norm === "revoked" || norm === "expired") return "danger";
  return "neutral";
}
function renderUsageMeta(React, opts) {
  var _a;
  const tone = opts.state === "live" ? "ok" : opts.state === "stale" ? "warn" : "danger";
  const stateLabel = opts.label || (opts.state === "live" ? "Ao vivo" : opts.state === "stale" ? "Em cache" : "Erro");
  const ts = toEpochMs(opts.updatedAt);
  const HostRel = (_a = opts.hostUI) == null ? void 0 : _a.RelativeTime;
  const ageNode = opts.updatedAt && typeof HostRel === "function" && ts !== null ? React.createElement(HostRel, { timestamp: ts }) : opts.updatedAt ? formatRelativeAge(opts.updatedAt) : null;
  return React.createElement(
    "span",
    { className: "ut-meta", "data-state": opts.state, title: opts.source },
    React.createElement(
      "span",
      { className: "ut-meta-status" },
      React.createElement("span", { className: "ut-dot", "data-tone": tone, "aria-hidden": "true" }),
      React.createElement("span", null, stateLabel)
    ),
    ageNode ? React.createElement("span", { className: "nm-num" }, ageNode) : null
  );
}
async function fetchUsageTabBundle(client, period, options) {
  var _a, _b;
  const range = resolveUsagePeriodRange(period, options == null ? void 0 : options.now, options == null ? void 0 : options.timezone);
  const granularity = (options == null ? void 0 : options.granularity) || range.granularity;
  const filterParams = {
    start_date: range.start_date,
    end_date: range.end_date,
    timezone: range.timezone
  };
  const [stats, snapshot, apiKeys, errors, logs] = await Promise.all([
    client.getUsageStats(filterParams),
    client.getDashboardSnapshotV2({
      ...filterParams,
      granularity,
      include_trend: true,
      include_model_stats: true,
      include_group_stats: false
    }),
    client.listApiKeys({ page: 1, page_size: 100 }),
    client.listUsageErrors({ ...filterParams, page: 1, page_size: 100 }),
    client.listUsage({ ...filterParams, page: 1, page_size: 100 })
  ]);
  let trendFallback = null;
  if (snapshot.status !== "error" && (!Array.isArray((_a = snapshot.data) == null ? void 0 : _a.trend) || snapshot.data.trend.length === 0)) {
    trendFallback = await client.getDashboardTrend({
      ...filterParams,
      granularity
    });
  }
  let apiKeysUsage;
  const keyIds = Array.isArray((_b = apiKeys.data) == null ? void 0 : _b.items) ? apiKeys.data.items.map((k) => k.id).filter((id) => typeof id === "number" && Number.isFinite(id)) : [];
  if (keyIds.length > 0) {
    apiKeysUsage = await client.getApiKeysUsage(keyIds);
  } else {
    apiKeysUsage = {
      status: apiKeys.status === "error" ? "error" : "empty",
      data: apiKeys.status === "error" ? null : { stats: {} },
      fetched_at: apiKeys.fetched_at,
      source: apiKeys.source,
      route: "/usage/dashboard/api-keys-usage",
      error: apiKeys.error
    };
  }
  return {
    period,
    granularity,
    range,
    stats,
    snapshot,
    trendFallback,
    apiKeys,
    apiKeysUsage,
    errors,
    logs,
    logsNotice: null
  };
}
async function fetchUsageTabBundleViaMcp(ctx, period, options) {
  var _a, _b, _c, _d, _e, _f, _g, _h;
  const now = (options == null ? void 0 : options.now) || /* @__PURE__ */ new Date();
  const range = resolveUsagePeriodRange(period, now, options == null ? void 0 : options.timezone);
  const granularity = (options == null ? void 0 : options.granularity) || range.granularity;
  const mcp = (options == null ? void 0 : options.mcpClient) || createNexusMindMcpClient(ctx, {
    getToken: (options == null ? void 0 : options.getToken) || (() => null),
    now: () => now.getTime()
  });
  const filterParams = {
    start_date: range.start_date,
    end_date: range.end_date,
    timezone: range.timezone
  };
  const todayKey = getTodayDateKey(now.getTime());
  const [stats, curve, logsAgg, apiKeys] = await Promise.all([
    mcp.getUsageStats(filterParams),
    mcp.fetchDailyUsageCurve({
      start_date: range.start_date,
      end_date: range.end_date,
      timezone: range.timezone,
      concurrency: (options == null ? void 0 : options.maxConcurrency) ?? 6,
      todayDateKey: todayKey
    }),
    mcp.fetchPaginatedUsageLogs({
      ...filterParams,
      pageSize: 100,
      maxPages: (options == null ? void 0 : options.maxLogPages) ?? 5
    }),
    mcp.listApiKeys({ page: 1, page_size: 100 })
  ]);
  const trendPoints = ((_a = curve.data) == null ? void 0 : _a.trend) || [];
  const modelStats = ((_b = logsAgg.data) == null ? void 0 : _b.byModel) || [];
  const snapshotStatus = curve.status === "error" && logsAgg.status === "error" ? "error" : curve.status === "stale" || logsAgg.status === "stale" ? "stale" : trendPoints.length > 0 || modelStats.length > 0 ? "live" : "empty";
  const snapshot = {
    status: snapshotStatus,
    data: snapshotStatus === "error" ? null : {
      generated_at: curve.fetched_at || logsAgg.fetched_at || now.toISOString(),
      start_date: range.start_date,
      end_date: range.end_date,
      granularity,
      trend: trendPoints,
      models: modelStats
    },
    fetched_at: curve.fetched_at || logsAgg.fetched_at || stats.fetched_at,
    source: curve.source !== "none" ? curve.source : logsAgg.source,
    route: "mcp:user_get_usage_stats+user_list_usage",
    error: snapshotStatus === "error" ? curve.error || logsAgg.error : void 0
  };
  const apiKeysUsageStats = {};
  const byApiKey = ((_c = logsAgg.data) == null ? void 0 : _c.byApiKey) || {};
  for (const [keyId, entry] of Object.entries(byApiKey)) {
    apiKeysUsageStats[keyId] = {
      api_key_id: Number(keyId),
      today_actual_cost: entry.actual_cost,
      total_actual_cost: entry.actual_cost
    };
  }
  const apiKeysUsage = {
    status: apiKeys.status === "error" ? "error" : Object.keys(apiKeysUsageStats).length > 0 ? logsAgg.status === "stale" ? "stale" : "live" : "empty",
    data: apiKeys.status === "error" ? null : { stats: apiKeysUsageStats },
    fetched_at: logsAgg.fetched_at || apiKeys.fetched_at,
    source: logsAgg.source,
    route: "mcp:user_list_usage",
    error: apiKeys.status === "error" ? apiKeys.error : void 0
  };
  const errors = {
    status: "empty",
    data: { items: [], total: 0, page: 1, page_size: 100, pages: 0 },
    fetched_at: stats.fetched_at,
    source: stats.source,
    route: "mcp:unavailable"
  };
  const logsState = logsAgg.status === "error" ? {
    status: "error",
    data: null,
    fetched_at: logsAgg.fetched_at,
    source: logsAgg.source,
    route: logsAgg.route,
    error: logsAgg.error
  } : {
    status: logsAgg.status,
    data: {
      items: ((_d = logsAgg.data) == null ? void 0 : _d.items) || [],
      total: ((_e = logsAgg.data) == null ? void 0 : _e.total) || 0,
      page: 1,
      page_size: ((_f = logsAgg.data) == null ? void 0 : _f.pageSize) || 100,
      pages: ((_g = logsAgg.data) == null ? void 0 : _g.pagesFetched) || 1
    },
    fetched_at: logsAgg.fetched_at,
    source: logsAgg.source,
    route: logsAgg.route,
    error: logsAgg.error
  };
  return {
    period,
    granularity,
    range,
    stats,
    snapshot,
    trendFallback: null,
    apiKeys,
    apiKeysUsage,
    errors,
    logs: logsState,
    logsNotice: ((_h = logsAgg.data) == null ? void 0 : _h.notice) ?? null
  };
}
function createUsageTabComponent(ctx) {
  const React = ctx == null ? void 0 : ctx.react;
  const SharedTrendAreaChart = createTrendAreaChartComponent(React);
  return function UsageTab(props) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j;
    const { token, loadToken, hostUI = null, apiClient } = props;
    const [period, setPeriod] = React.useState("7d");
    const [granularityOverride, setGranularityOverride] = React.useState(null);
    const [trendMetric, setTrendMetric] = React.useState("actual_cost");
    const [bundle, setBundle] = React.useState(null);
    const [loading, setLoading] = React.useState(false);
    const effectiveGranularity = granularityOverride || (period === "today" ? "hour" : "day");
    const resolveToken = React.useCallback(async () => {
      if (token && token.trim()) return token.trim();
      if (loadToken) return loadToken();
      return null;
    }, [token, loadToken]);
    const clientRef = React.useRef(null);
    if (!clientRef.current) {
      clientRef.current = apiClient || createNexusMindApiClient(ctx, {
        getToken: resolveToken
      });
    } else if (apiClient && clientRef.current !== apiClient) {
      clientRef.current = apiClient;
    }
    const loadBundle = React.useCallback(
      async (targetPeriod, targetGranularity) => {
        setLoading(true);
        try {
          if (!apiClient) {
            const tok = await resolveToken();
            if (shouldUseMcp(tok)) {
              const next2 = await fetchUsageTabBundleViaMcp(ctx, targetPeriod, {
                granularity: targetGranularity,
                getToken: () => tok
              });
              setBundle(next2);
              return;
            }
          }
          if (!clientRef.current) return;
          const next = await fetchUsageTabBundle(clientRef.current, targetPeriod, {
            granularity: targetGranularity
          });
          setBundle(next);
        } finally {
          setLoading(false);
        }
      },
      [apiClient, resolveToken]
    );
    React.useEffect(() => {
      loadBundle(period, effectiveGranularity);
    }, [period, effectiveGranularity, loadBundle]);
    const handlePeriodChange = (nextPeriod) => {
      const valid = nextPeriod === "today" || nextPeriod === "30d" ? nextPeriod : "7d";
      setPeriod(valid);
      setGranularityOverride(null);
    };
    const statsState = (bundle == null ? void 0 : bundle.stats) || null;
    const snapshotState = (bundle == null ? void 0 : bundle.snapshot) || null;
    const statsData = (statsState == null ? void 0 : statsState.data) || null;
    const trendPoints = extractTrendPoints(bundle);
    const modelStats = extractModelStats(bundle);
    const keyRows = mergeApiKeysWithUsage((_a = bundle == null ? void 0 : bundle.apiKeys.data) == null ? void 0 : _a.items, (_b = bundle == null ? void 0 : bundle.apiKeysUsage.data) == null ? void 0 : _b.stats);
    const errorGroups = groupUsageErrorsByStatus((_c = bundle == null ? void 0 : bundle.errors.data) == null ? void 0 : _c.items);
    const agentReport = React.useMemo(
      () => {
        var _a2;
        return aggregateUsageByAgent(((_a2 = bundle == null ? void 0 : bundle.logs.data) == null ? void 0 : _a2.items) || []);
      },
      [(_d = bundle == null ? void 0 : bundle.logs.data) == null ? void 0 : _d.items]
    );
    const primaryErrorTag = formatUsageErrorTag(statsState) || formatUsageErrorTag(snapshotState);
    const headerState = primaryErrorTag ? "error" : mapResourceStateToDataAge(statsState || snapshotState);
    const headerUpdatedAt = (statsState == null ? void 0 : statsState.fetched_at) || (snapshotState == null ? void 0 : snapshotState.fetched_at) || null;
    const periodControl = (hostUI == null ? void 0 : hostUI.Tabs) ? React.createElement(hostUI.Tabs, {
      items: USAGE_PERIOD_OPTIONS.map((o) => ({ id: o.id, label: o.label })),
      value: period,
      onChange: handlePeriodChange,
      variant: "segmented"
    }) : React.createElement(
      "div",
      { className: "nm-segmented", role: "tablist", "aria-label": "Período de uso" },
      ...USAGE_PERIOD_OPTIONS.map(
        (opt) => React.createElement(
          "button",
          {
            key: opt.id,
            type: "button",
            role: "tab",
            "aria-selected": period === opt.id,
            className: "nm-seg-btn",
            "data-active": period === opt.id ? "true" : "false",
            onClick: () => handlePeriodChange(opt.id)
          },
          opt.label
        )
      )
    );
    const headerBar = React.createElement(
      "div",
      {
        className: "nm-shell-header-row",
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px"
        }
      },
      React.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 } },
        React.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          React.createElement("h3", { className: "nm-shell-title" }, "Uso"),
          primaryErrorTag ? React.createElement("span", { className: "nm-pill", "data-tone": "danger" }, primaryErrorTag) : null
        ),
        renderUsageMeta(React, {
          source: "Sub2API",
          updatedAt: headerUpdatedAt,
          state: headerState,
          label: primaryErrorTag || void 0,
          hostUI
        })
      ),
      React.createElement(
        "div",
        { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
        periodControl,
        React.createElement(
          "button",
          {
            type: "button",
            className: "nm-btn",
            disabled: loading,
            onClick: () => loadBundle(period, effectiveGranularity)
          },
          loading ? "Atualizando…" : "Atualizar"
        )
      )
    );
    const cacheTokensTotal = statsData && typeof statsData.total_cache_tokens === "number" ? statsData.total_cache_tokens : statsData && (typeof statsData.total_cache_creation_tokens === "number" || typeof statsData.total_cache_read_tokens === "number") ? (statsData.total_cache_creation_tokens || 0) + (statsData.total_cache_read_tokens || 0) : null;
    const kpiSection = loading && !bundle ? renderSkeleton(React, { count: 4, height: 76 }) : React.createElement(
      "section",
      { className: "ut-summary", "data-section": "usage-kpis" },
      React.createElement(
        "div",
        { className: "ut-summary-hero" },
        React.createElement(
          "div",
          null,
          React.createElement("div", { className: "ut-summary-kicker" }, "Custo cobrado no período"),
          React.createElement("div", { className: "ut-summary-cost" }, formatUsageCostUsd(statsData == null ? void 0 : statsData.total_actual_cost)),
          React.createElement(
            "div",
            { className: "ut-summary-sub" },
            statsData && typeof statsData.total_cost === "number" ? `Preço de tabela: ${formatUsageCostUsd(statsData.total_cost)}` : bundle ? `Janela ${formatUsagePeriodLabelPtBr(bundle.range.start_date, bundle.range.end_date)}` : "Sem leitura no período"
          )
        ),
        bundle ? React.createElement(
          "span",
          { className: "ut-strip-sub" },
          formatUsagePeriodLabelPtBr(bundle.range.start_date, bundle.range.end_date)
        ) : null
      ),
      React.createElement(
        "div",
        { className: "ut-summary-strip" },
        React.createElement(
          "div",
          { className: "ut-strip-cell" },
          React.createElement("span", { className: "ut-strip-label" }, "Requisições"),
          React.createElement("span", { className: "ut-strip-val" }, formatUsageNumber(statsData == null ? void 0 : statsData.total_requests)),
          React.createElement(
            "span",
            { className: "ut-strip-sub" },
            (statsState == null ? void 0 : statsState.status) === "stale" ? "Cache local" : "Chamadas contabilizadas"
          )
        ),
        React.createElement(
          "div",
          { className: "ut-strip-cell" },
          React.createElement("span", { className: "ut-strip-label" }, "Tokens"),
          React.createElement("span", { className: "ut-strip-val" }, formatUsageTokens(statsData == null ? void 0 : statsData.total_tokens)),
          React.createElement(
            "span",
            { className: "ut-strip-sub" },
            statsData ? `Entrada ${formatUsageTokens(statsData.total_input_tokens)}, saída ${formatUsageTokens(statsData.total_output_tokens)}, cache ${formatUsageTokens(cacheTokensTotal)}` : "Entrada, saída e cache"
          )
        ),
        React.createElement(
          "div",
          { className: "ut-strip-cell" },
          React.createElement("span", { className: "ut-strip-label" }, "Duração média"),
          React.createElement("span", { className: "ut-strip-val" }, formatUsageDurationMs(statsData == null ? void 0 : statsData.average_duration_ms)),
          React.createElement(
            "span",
            { className: "ut-strip-sub" },
            (statsState == null ? void 0 : statsState.status) === "stale" ? "Cache local" : "Tempo médio por resposta"
          )
        )
      )
    );
    const trendErrorTag = formatUsageErrorTag(snapshotState) || formatUsageErrorTag(bundle == null ? void 0 : bundle.trendFallback);
    const formatTrendVal = (v) => {
      if (trendMetric === "requests") return formatUsageNumber(v);
      if (trendMetric === "total_tokens") return formatUsageTokens(v);
      return formatUsageCostUsd(v);
    };
    const areaPoints = trendPoints.map((pt) => {
      const label = formatTrendAxisLabel(pt.date, effectiveGranularity);
      const val = trendMetric === "requests" ? pt.requests : trendMetric === "total_tokens" ? pt.total_tokens : pt.actual_cost;
      return {
        id: pt.date,
        label,
        value: val,
        tooltipTitle: label,
        tooltipValue: formatTrendVal(val),
        tooltipSub: `${formatUsageTokens(pt.total_tokens)} tokens, ${formatUsageNumber(pt.requests)} requisições`
      };
    });
    const trendCard = React.createElement(
      "section",
      { className: "ui-card-pad", "data-section": "usage-trend" },
      React.createElement(
        "div",
        { className: "ut-section-head" },
        React.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          React.createElement("h4", { className: "ut-section-title" }, "Tendência"),
          React.createElement(
            "span",
            { className: "nm-pill" },
            effectiveGranularity === "hour" ? "por hora" : "por dia"
          ),
          trendErrorTag ? React.createElement("span", { className: "nm-pill", "data-tone": "danger" }, trendErrorTag) : null
        ),
        React.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" } },
          React.createElement(
            "div",
            { className: "nm-segmented" },
            ...[
              { id: "actual_cost", label: "Custo" },
              { id: "requests", label: "Requisições" },
              { id: "total_tokens", label: "Tokens" }
            ].map(
              (m) => React.createElement(
                "button",
                {
                  key: m.id,
                  type: "button",
                  className: "nm-seg-btn",
                  "data-active": trendMetric === m.id ? "true" : "false",
                  onClick: () => setTrendMetric(m.id)
                },
                m.label
              )
            )
          ),
          React.createElement(
            "div",
            { className: "nm-segmented" },
            ...[
              { id: "hour", label: "Hora" },
              { id: "day", label: "Dia" }
            ].map(
              (g) => React.createElement(
                "button",
                {
                  key: g.id,
                  type: "button",
                  className: "nm-seg-btn",
                  "data-active": effectiveGranularity === g.id ? "true" : "false",
                  onClick: () => setGranularityOverride(g.id)
                },
                g.label
              )
            )
          )
        )
      ),
      trendErrorTag ? renderEmptyState(React, {
        title: `Falha ao carregar tendência (${trendErrorTag})`,
        description: ((_e = snapshotState == null ? void 0 : snapshotState.error) == null ? void 0 : _e.message) || "A API não respondeu para o período selecionado.",
        hostUI
      }) : areaPoints.length > 0 ? React.createElement(SharedTrendAreaChart, {
        points: areaPoints,
        width: 680,
        height: 160,
        tone: trendMetric === "actual_cost" ? "accent" : trendMetric === "requests" ? "info" : "ok",
        accentColor: trendMetric === "actual_cost" ? "var(--affordance-accent-prominent, var(--nm-primary, AccentColor))" : void 0,
        panelBgColor: "var(--nm-card-bg, var(--bg-panel, Canvas))",
        gridColor: "var(--nm-border, var(--border-primary))",
        mutedColor: "var(--nm-muted, var(--text-tertiary))",
        borderStrongColor: "var(--nm-border-strong, var(--border-prominent))",
        surfaceInsetColor: "var(--nm-surface-inset, var(--surface-inset, Canvas))",
        ariaLabel: "Gráfico de tendência de uso"
      }) : renderEmptyState(React, {
        title: "Sem série temporal no período",
        description: "Nenhum ponto de consumo retornado pelo gateway para esta janela.",
        hostUI
      })
    );
    const modelsCard = React.createElement(
      "section",
      { className: "ui-card-pad", "data-section": "usage-models" },
      React.createElement(
        "div",
        { className: "ut-section-head" },
        React.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          React.createElement("h4", { className: "ut-section-title" }, "Ranking de modelos"),
          (bundle == null ? void 0 : bundle.logsNotice) ? React.createElement("span", { className: "nm-pill" }, bundle.logsNotice) : null
        ),
        renderUsageMeta(React, {
          source: "snapshot-v2",
          updatedAt: (snapshotState == null ? void 0 : snapshotState.fetched_at) || null,
          state: mapResourceStateToDataAge(snapshotState),
          label: formatUsageErrorTag(snapshotState) || void 0,
          hostUI
        })
      ),
      formatUsageErrorTag(snapshotState) ? renderEmptyState(React, {
        title: `Ranking indisponível (${formatUsageErrorTag(snapshotState)})`,
        description: (_f = snapshotState == null ? void 0 : snapshotState.error) == null ? void 0 : _f.message,
        hostUI
      }) : modelStats.length === 0 ? renderEmptyState(React, {
        title: "Sem consumo por modelo",
        description: "Nenhuma requisição registrada no período selecionado.",
        hostUI
      }) : React.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "12px" } },
        renderBarList(React, {
          items: modelStats.slice(0, 12).map((m) => ({
            id: m.model,
            label: m.model,
            value: m.actual_cost > 0 ? m.actual_cost : m.requests,
            valueLabel: `${formatUsageCostUsd(m.actual_cost)} (${formatUsageNumber(m.requests)} requisições)`,
            tone: "accent"
          })),
          ariaLabel: "Ranking de modelos por custo cobrado"
        }),
        React.createElement(
          "div",
          { style: { display: "flex", flexWrap: "wrap", gap: "6px" } },
          ...modelStats.slice(0, 6).map(
            (m) => renderMetricChip(React, {
              kind: "cost",
              label: m.model,
              value: `${formatUsageTokens(m.total_tokens)} tokens`,
              tone: "info"
            })
          )
        )
      )
    );
    const keysErrorTag = formatUsageErrorTag(bundle == null ? void 0 : bundle.apiKeys) || formatUsageErrorTag(bundle == null ? void 0 : bundle.apiKeysUsage);
    const apiKeysCard = React.createElement(
      "section",
      { className: "ui-card", "data-section": "usage-api-keys" },
      React.createElement(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "8px",
            padding: "14px 16px 10px"
          }
        },
        React.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          React.createElement("h4", { className: "ut-section-title" }, "Chaves de API"),
          keysErrorTag ? React.createElement("span", { className: "nm-pill", "data-tone": "danger" }, keysErrorTag) : null
        ),
        renderUsageMeta(React, {
          source: "api-keys-usage",
          updatedAt: (bundle == null ? void 0 : bundle.apiKeysUsage.fetched_at) || (bundle == null ? void 0 : bundle.apiKeys.fetched_at) || null,
          state: keysErrorTag ? "error" : mapResourceStateToDataAge(bundle == null ? void 0 : bundle.apiKeys),
          label: keysErrorTag || void 0,
          hostUI
        })
      ),
      formatUsageErrorTag(bundle == null ? void 0 : bundle.apiKeys) ? React.createElement(
        "div",
        { style: { padding: "0 16px 16px" } },
        renderEmptyState(React, {
          title: `Chaves indisponíveis (${formatUsageErrorTag(bundle == null ? void 0 : bundle.apiKeys)})`,
          description: (_g = bundle == null ? void 0 : bundle.apiKeys.error) == null ? void 0 : _g.message,
          hostUI
        })
      ) : keyRows.length === 0 ? React.createElement(
        "div",
        { style: { padding: "0 16px 16px" } },
        renderEmptyState(React, {
          title: "Nenhuma chave de API encontrada",
          description: "Crie ou vincule uma chave na conta NexusMind para acompanhar o consumo por chave.",
          hostUI
        })
      ) : React.createElement(
        "div",
        { style: { width: "100%", overflowX: "auto" } },
        React.createElement(
          "table",
          { className: "nm-table" },
          React.createElement(
            "thead",
            null,
            React.createElement(
              "tr",
              null,
              React.createElement("th", null, "Chave"),
              React.createElement("th", null, "Status"),
              React.createElement("th", null, "Hoje"),
              React.createElement("th", null, "Acumulado"),
              React.createElement("th", null, "Cota"),
              React.createElement("th", null, "Último uso")
            )
          ),
          React.createElement(
            "tbody",
            null,
            ...keyRows.map((row) => {
              const quotaLabel = row.quota !== null && row.quota > 0 ? `${formatUsageCostUsd(row.quota_used)} / ${formatUsageCostUsd(row.quota)}` : row.quota === 0 ? "ilimitada" : "—";
              return React.createElement(
                "tr",
                { key: row.id },
                React.createElement(
                  "td",
                  null,
                  React.createElement("div", { style: { fontWeight: 600 } }, row.name),
                  row.group_name ? React.createElement(
                    "div",
                    { style: { fontSize: "11.5px", color: "var(--nm-muted)" } },
                    row.group_name
                  ) : null
                ),
                React.createElement(
                  "td",
                  null,
                  React.createElement(
                    "span",
                    { className: "nm-pill", "data-tone": toneForKeyStatus(row.status) },
                    row.status
                  )
                ),
                React.createElement("td", { className: "nm-num" }, formatUsageCostUsd(row.today_cost)),
                React.createElement("td", { className: "nm-num" }, formatUsageCostUsd(row.total_cost)),
                React.createElement("td", { className: "nm-num" }, quotaLabel),
                React.createElement("td", { className: "nm-num" }, formatUsageDateTimeShort(row.last_used_at))
              );
            })
          )
        )
      )
    );
    const errorsErrorTag = formatUsageErrorTag(bundle == null ? void 0 : bundle.errors);
    const errorsCard = React.createElement(
      "section",
      { className: "ui-card-pad", "data-section": "usage-errors" },
      React.createElement(
        "div",
        { className: "ut-section-head" },
        React.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          React.createElement("h4", { className: "ut-section-title" }, "Erros por status HTTP"),
          errorsErrorTag ? React.createElement("span", { className: "nm-pill", "data-tone": "danger" }, errorsErrorTag) : null
        ),
        renderUsageMeta(React, {
          source: "/usage/errors",
          updatedAt: (bundle == null ? void 0 : bundle.errors.fetched_at) || null,
          state: mapResourceStateToDataAge(bundle == null ? void 0 : bundle.errors),
          label: errorsErrorTag || void 0,
          hostUI
        })
      ),
      errorsErrorTag ? renderEmptyState(React, {
        title: `Falha ao consultar erros (${errorsErrorTag})`,
        description: ((_h = bundle == null ? void 0 : bundle.errors.error) == null ? void 0 : _h.http_status) === 403 ? "Visualização de erros por usuário desabilitada no servidor ou sem permissão." : (_i = bundle == null ? void 0 : bundle.errors.error) == null ? void 0 : _i.message,
        hostUI
      }) : errorGroups.length === 0 ? renderEmptyState(React, {
        title: "Nenhum erro no período",
        description: "Nenhuma requisição com falha retornada por /usage/errors nesta janela.",
        hostUI
      }) : React.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "8px" } },
        ...errorGroups.map((grp) => {
          const catSummary = Object.entries(grp.categories).sort((a, b) => b[1] - a[1]).map(([cat, count]) => `${cat} (${count})`).join(", ");
          return React.createElement(
            "div",
            {
              key: grp.status_code,
              className: "nm-list-row",
              style: { padding: "8px 0" }
            },
            React.createElement(
              "div",
              { style: { display: "flex", flexDirection: "column", gap: "2px", minWidth: 0 } },
              React.createElement(
                "div",
                { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
                React.createElement(
                  "span",
                  { className: "nm-pill", "data-tone": toneForHttpStatus(grp.status_code) },
                  `HTTP ${grp.status_code}`
                ),
                React.createElement(
                  "span",
                  { style: { fontSize: "12px", color: "var(--nm-fg-secondary)" } },
                  catSummary
                )
              ),
              grp.sample_message ? React.createElement(
                "span",
                {
                  style: {
                    fontSize: "11.5px",
                    color: "var(--nm-muted)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap"
                  }
                },
                grp.sample_message
              ) : null
            ),
            renderMetricChip(React, {
              kind: "custom",
              label: "ocorrências",
              value: formatUsageNumber(grp.count),
              tone: toneForHttpStatus(grp.status_code)
            })
          );
        })
      )
    );
    const logsErrorTag = formatUsageErrorTag(bundle == null ? void 0 : bundle.logs);
    const hasAttributedAgents = agentReport.totals.attributed_requests > 0;
    const byAgentCard = React.createElement(
      "section",
      { className: "ui-card-pad", "data-section": "usage-by-agent" },
      React.createElement(
        "div",
        { className: "ut-section-head" },
        React.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          React.createElement("h4", { className: "ut-section-title" }, "Por agente"),
          React.createElement("span", { className: "nm-pill nm-mono" }, `${SESSION_ID_PREFIX}<slug>`),
          (bundle == null ? void 0 : bundle.logsNotice) ? React.createElement("span", { className: "nm-pill" }, bundle.logsNotice) : null,
          logsErrorTag ? React.createElement("span", { className: "nm-pill", "data-tone": "danger" }, logsErrorTag) : null
        ),
        renderUsageMeta(React, {
          source: "/usage",
          updatedAt: (bundle == null ? void 0 : bundle.logs.fetched_at) || null,
          state: mapResourceStateToDataAge(bundle == null ? void 0 : bundle.logs),
          label: logsErrorTag || void 0,
          hostUI
        })
      ),
      logsErrorTag ? renderEmptyState(React, {
        title: `Logs de uso indisponíveis (${logsErrorTag})`,
        description: (_j = bundle == null ? void 0 : bundle.logs.error) == null ? void 0 : _j.message,
        hostUI
      }) : !hasAttributedAgents ? renderEmptyState(React, {
        title: "Agentes ainda não se identificam nas requisições",
        description: agentReport.totals.unattributed_requests > 0 ? `${formatUsageNumber(agentReport.totals.unattributed_requests)} requisições no período chegaram sem session_id "${SESSION_ID_PREFIX}<slug>". Assim que os agentes enviarem o cabeçalho de sessão, o custo por agente aparece aqui.` : `Nenhuma requisição identificada com session_id "${SESSION_ID_PREFIX}<slug>" neste período.`,
        hostUI
      }) : React.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "12px" } },
        renderBarList(React, {
          items: agentReport.agents.map((ag) => {
            const isAttributed = ag.agent !== UNATTRIBUTED_AGENT;
            return {
              id: ag.agent,
              label: ag.agent,
              value: ag.actual_cost > 0 ? ag.actual_cost : ag.requests,
              valueLabel: `${formatUsageCostUsd(ag.actual_cost)} (${formatUsageNumber(ag.requests)} requisições)`,
              tone: isAttributed ? "accent" : "info"
            };
          }),
          ariaLabel: "Consumo agrupado por agente"
        }),
        React.createElement(
          "div",
          { style: { display: "flex", flexWrap: "wrap", gap: "6px" } },
          ...agentReport.agents.map((ag) => {
            const isAttributed = ag.agent !== UNATTRIBUTED_AGENT;
            return renderMetricChip(React, {
              kind: "cost",
              label: ag.agent,
              value: `${formatUsageTokens(ag.tokens.total)} tokens, p50 ${formatUsageDurationMs(ag.duration_ms.p50)}`,
              tone: isAttributed ? "ok" : "neutral"
            });
          })
        )
      )
    );
    return React.createElement(
      "div",
      {
        className: "nm-shell-body",
        "data-usage-tab": "true",
        "data-usage-period": period
      },
      React.createElement("style", { "data-usage-tab-css": "true" }, USAGE_TAB_CSS),
      headerBar,
      kpiSection,
      trendCard,
      React.createElement("div", { className: "ut-grid2" }, modelsCard, errorsCard),
      apiKeysCard,
      byAgentCard
    );
  };
}
const SEMANTIC_HEX_ALLOWLIST = Object.freeze({
  ok: "#3dd68c",
  warn: "#fbbf24",
  danger: "#f87171",
  info: "#60a5fa"
});
const NEXUSMIND_THEME_CSS = `
[data-nexusmind-root="true"] {
  /* Superfícies & texto 100% herdados do Buzz Desktop (sem hex fixos) */
  --nm-bg: var(--bg-app, var(--surface-base, Canvas));
  --nm-fg: var(--text-primary, var(--text-standard, CanvasText));
  --nm-fg-secondary: var(--text-secondary, var(--text-subtle, color-mix(in srgb, currentColor 76%, transparent)));
  --nm-muted: var(--text-tertiary, var(--text-metadata, color-mix(in srgb, currentColor 54%, transparent)));
  --nm-card: var(--bg-panel, var(--surface-panel, var(--nm-bg)));
  --nm-surface: var(--affordance-subtle, var(--surface-inset, color-mix(in srgb, currentColor 6%, transparent)));
  --nm-surface-hover: var(--affordance-subtle-hover, color-mix(in srgb, currentColor 10%, transparent));
  --nm-inset: var(--surface-inset, var(--bg-app, color-mix(in srgb, currentColor 4%, transparent)));
  --nm-selected: var(--affordance-selected, color-mix(in srgb, currentColor 12%, transparent));
  --nm-border: var(--border-primary, var(--border-standard, color-mix(in srgb, currentColor 12%, transparent)));
  --nm-border-strong: var(--border-prominent, var(--border-control, color-mix(in srgb, currentColor 22%, transparent)));

  /* Acento 100% herdado do Buzz Desktop (Bee, Citrus, Cobalt, Iris, Magenta, Mono) */
  --nm-primary: var(--affordance-accent-prominent, var(--accent-9, AccentColor));
  --nm-primary-hover: var(--affordance-accent-prominent-hover, var(--accent-10, var(--nm-primary)));
  --nm-primary-pressed: var(--affordance-accent-prominent-pressed, var(--accent-pressed, var(--nm-primary)));
  --nm-primary-fg: var(--text-on-accent, var(--accent-contrast, Canvas));
  --nm-primary-soft: var(--accent-3, color-mix(in srgb, var(--nm-primary) 14%, transparent));
  --nm-primary-border: var(--accent-7, color-mix(in srgb, var(--nm-primary) 42%, transparent));
  --nm-primary-text: var(--accent-link, var(--accent-11, var(--nm-primary)));

  /* Estados semânticos (únicas cores hex fixas permitidas como fallback) */
  --nm-ok: var(--green-11, ${SEMANTIC_HEX_ALLOWLIST.ok});
  --nm-ok-soft: var(--green-3, color-mix(in srgb, var(--nm-ok) 14%, transparent));
  --nm-ok-border: var(--green-7, color-mix(in srgb, var(--nm-ok) 38%, transparent));
  --nm-warn: var(--amber-11, ${SEMANTIC_HEX_ALLOWLIST.warn});
  --nm-warn-soft: var(--amber-3, color-mix(in srgb, var(--nm-warn) 14%, transparent));
  --nm-warn-border: var(--amber-7, color-mix(in srgb, var(--nm-warn) 38%, transparent));
  --nm-danger: var(--red-11, ${SEMANTIC_HEX_ALLOWLIST.danger});
  --nm-danger-soft: var(--red-3, color-mix(in srgb, var(--nm-danger) 14%, transparent));
  --nm-danger-border: var(--red-7, color-mix(in srgb, var(--nm-danger) 42%, transparent));
  --nm-info: var(--blue-11, ${SEMANTIC_HEX_ALLOWLIST.info});
  --nm-info-soft: var(--blue-3, color-mix(in srgb, var(--nm-info) 14%, transparent));
  --nm-info-border: var(--blue-7, color-mix(in srgb, var(--nm-info) 38%, transparent));

  /* Geometria & espaçamento nativos do Buzz 1.0.14 */
  --nm-panel-inset: var(--space-panel-inset, 16px);
  --nm-space-2: var(--space-2, 8px);
  --nm-gutter: 12px;
  --nm-radius-card: 16px;
  --nm-radius-control: 10px;
  --nm-radius-pill: 9999px;

  --nm-font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;

  color: var(--nm-fg);
  font-family: inherit;
  box-sizing: border-box;
  -webkit-font-smoothing: antialiased;
}

[data-nexusmind-root="true"] *,
[data-nexusmind-root="true"] *::before,
[data-nexusmind-root="true"] *::after {
  box-sizing: border-box;
}

[data-nexusmind-root="true"] button,
[data-nexusmind-root="true"] input,
[data-nexusmind-root="true"] select,
[data-nexusmind-root="true"] textarea {
  font-family: inherit;
  font-size: inherit;
}

/* ── Workspace & AppShell ────────────────────────────────────────────────── */
.nm-workspace {
  width: 100%;
  height: 100%;
  min-height: 100%;
  min-width: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  background: transparent;
}

.nm-container {
  width: 100%;
  max-width: 1180px;
  min-width: 0;
  margin: 0 auto;
  padding: var(--nm-panel-inset) var(--nm-panel-inset) 40px;
  display: flex;
  flex-direction: column;
  gap: var(--nm-gutter);
}

.nm-shell {
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--nm-gutter);
}

.nm-shell-header,
.nm-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--nm-gutter);
  flex-wrap: wrap;
  min-width: 0;
}

.nm-brand,
.nm-shell-title-group {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-right: auto;
  min-width: 0;
  flex-wrap: wrap;
}

.nm-brand-mark {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: var(--nm-primary);
  color: var(--nm-primary-fg);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 14px;
  flex-shrink: 0;
}

.nm-shell-title {
  font-size: 17px;
  font-weight: 600;
  margin: 0;
  color: var(--nm-fg);
  letter-spacing: -0.01em;
  line-height: 1.25;
  white-space: nowrap;
}

.nm-health-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--nm-fg-secondary);
  padding: 3px 9px 3px 7px;
  border-radius: var(--nm-radius-pill);
  background: var(--nm-surface);
  white-space: nowrap;
}

.nm-led {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: var(--nm-radius-pill);
  background: var(--nm-muted);
  flex-shrink: 0;
}

.nm-led[data-tone="ok"] {
  background: var(--nm-ok);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--nm-ok) 22%, transparent);
}

.nm-led[data-tone="warn"] {
  background: var(--nm-warn);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--nm-warn) 22%, transparent);
}

.nm-led[data-tone="danger"] {
  background: var(--nm-danger);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--nm-danger) 22%, transparent);
}

.nm-account {
  font-size: 13px;
  color: var(--nm-fg-secondary);
  white-space: nowrap;
}

.nm-shell-actions {
  display: flex;
  align-items: center;
  gap: var(--nm-space-2);
  flex-wrap: wrap;
  min-width: 0;
}

/* Navegação v3: 6 abas curtas numa linha, rolagem horizontal se faltar espaço */
.nm-tabs {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 2px;
  border-bottom: 1px solid var(--nm-border);
  overflow-x: auto;
  scrollbar-width: none;
  max-width: 100%;
}

.nm-tabs::-webkit-scrollbar {
  display: none;
}

.nm-tab {
  border: 0;
  background: none;
  padding: 9px 12px 11px;
  color: var(--nm-fg-secondary);
  font-size: 13.5px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  transition: color 0.12s ease;
}

.nm-tab:hover {
  color: var(--nm-fg);
}

.nm-tab[aria-selected="true"] {
  color: var(--nm-fg);
  font-weight: 600;
}

.nm-tab[aria-selected="true"]::after {
  content: "";
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: -1px;
  height: 2px;
  border-radius: 2px;
  background: var(--nm-primary);
}

.nm-tab:focus-visible {
  outline: 2px solid var(--nm-primary);
  outline-offset: 2px;
}

.nm-tab-count {
  color: var(--nm-muted);
  font-weight: 400;
  margin-left: 2px;
  font-size: 12.5px;
}

.nm-shell-nav-wrap {
  display: flex;
  align-items: center;
  max-width: 100%;
  overflow-x: auto;
  scrollbar-width: none;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--nm-border);
}

.nm-shell-nav-wrap::-webkit-scrollbar {
  display: none;
}

.nm-status-banner {
  padding: 8px 12px;
  border-radius: var(--nm-radius-control);
  border: 1px solid var(--nm-border);
  background: var(--nm-surface);
  font-size: 12.5px;
  font-weight: 500;
  color: var(--nm-fg-secondary);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--nm-space-2);
}

.nm-status-banner[data-tone="ok"] {
  border-color: var(--nm-ok-border);
  color: var(--nm-ok);
}

.nm-status-banner[data-tone="danger"] {
  border-color: var(--nm-danger-border);
  color: var(--nm-danger);
}

.nm-routing-subnav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: nowrap;
  overflow-x: auto;
  scrollbar-width: none;
  max-width: 100%;
  gap: var(--nm-space-2);
}

.nm-routing-subnav::-webkit-scrollbar {
  display: none;
}

.nm-shell-body {
  display: flex;
  flex-direction: column;
  gap: var(--nm-gutter);
  min-width: 0;
}

/* Compatibilidade com cabeçalho anterior */
.nm-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--nm-gutter);
  padding-bottom: var(--nm-gutter);
  border-bottom: 1px solid var(--nm-border);
}

.nm-brand-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: var(--nm-primary-soft);
  border: 1px solid var(--nm-primary-border);
  color: var(--nm-primary-text);
  flex-shrink: 0;
}

/* ── Cards nativos (ui-card + 16px radius) ───────────────────────────────── */
.ui-card,
.nm-card {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: var(--nm-radius-card);
  overflow: hidden;
  min-width: 0;
}

.ui-card-pad,
.nm-card-pad {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: var(--nm-radius-card);
  padding: var(--nm-panel-inset);
  min-width: 0;
}

.nm-surface {
  background: var(--nm-surface);
  border: 1px solid var(--nm-border);
  border-radius: var(--nm-radius-control);
}

/* ── Grid & KpiTile ──────────────────────────────────────────────────────── */
.nm-kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: var(--nm-gutter);
}

.nm-kpi-card,
.nm-kpi-tile {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: var(--nm-radius-card);
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: var(--nm-space-2);
  min-width: 0;
  transition: border-color 0.14s ease;
}

.nm-kpi-card:hover,
.nm-kpi-tile:hover {
  border-color: var(--nm-border-strong);
}

.nm-kpi-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--nm-space-2);
  min-width: 0;
}

.nm-kpi-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--nm-muted);
}

.nm-kpi-val-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--nm-space-2);
  flex-wrap: wrap;
}

.nm-kpi-val {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--nm-fg);
  line-height: 1.15;
}

.nm-kpi-delta {
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  padding: 1px 6px;
  border-radius: var(--nm-radius-pill);
  border: 1px solid var(--nm-border);
  background: var(--nm-surface);
  color: var(--nm-fg-secondary);
}

.nm-kpi-delta[data-tone="ok"] {
  background: var(--nm-ok-soft);
  border-color: var(--nm-ok-border);
  color: var(--nm-ok);
}

.nm-kpi-delta[data-tone="warn"] {
  background: var(--nm-warn-soft);
  border-color: var(--nm-warn-border);
  color: var(--nm-warn);
}

.nm-kpi-delta[data-tone="danger"] {
  background: var(--nm-danger-soft);
  border-color: var(--nm-danger-border);
  color: var(--nm-danger);
}

.nm-kpi-delta[data-tone="info"] {
  background: var(--nm-info-soft);
  border-color: var(--nm-info-border);
  color: var(--nm-info);
}

.nm-kpi-sub {
  font-size: 11.5px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

/* ── StatusBorder (borda LED sutil inspirada no Hermes) ──────────────────── */
.nm-status-border {
  position: relative;
  border-radius: var(--nm-radius-card);
  border: 1px solid var(--nm-border);
  border-left-width: 3px;
  background: var(--nm-card);
  min-width: 0;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.nm-status-border[data-status="ok"] {
  border-left-color: var(--nm-ok);
}

.nm-status-border[data-status="degraded"] {
  border-left-color: var(--nm-warn);
}

.nm-status-border[data-status="failover"] {
  border-left-color: var(--nm-danger);
}

.nm-status-border[data-status="idle"] {
  border-left-color: var(--nm-border-strong);
}

.nm-status-border[data-pulse="true"][data-status="failover"] {
  box-shadow: inset 3px 0 10px -4px var(--nm-danger-soft);
}

/* ── DataAge (fonte + idade + estado live/stale/error) ───────────────────── */
.nm-data-age {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}

.nm-data-age-dot {
  width: 6px;
  height: 6px;
  border-radius: var(--nm-radius-pill);
  flex-shrink: 0;
  background: var(--nm-muted);
}

.nm-data-age[data-state="live"] .nm-data-age-dot {
  background: var(--nm-ok);
}

.nm-data-age[data-state="stale"] .nm-data-age-dot {
  background: var(--nm-warn);
}

.nm-data-age[data-state="error"] .nm-data-age-dot {
  background: var(--nm-danger);
}

.nm-data-age-state {
  font-weight: 600;
  font-size: 11px;
}

.nm-data-age[data-state="live"] .nm-data-age-state {
  color: var(--nm-ok);
}

.nm-data-age[data-state="stale"] .nm-data-age-state {
  color: var(--nm-warn);
}

.nm-data-age[data-state="error"] .nm-data-age-state {
  color: var(--nm-danger);
}

/* ── MetricChip (latência / sucesso / custo) ─────────────────────────────── */
.nm-metric-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: var(--nm-radius-pill);
  border: 1px solid var(--nm-border);
  background: var(--nm-surface);
  color: var(--nm-fg-secondary);
  font-size: 11px;
  line-height: 1.25;
  white-space: nowrap;
}

.nm-metric-chip-label {
  color: var(--nm-muted);
  font-weight: 500;
}

.nm-metric-chip-val {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  color: var(--nm-fg);
}

.nm-metric-chip[data-tone="ok"] {
  background: var(--nm-ok-soft);
  border-color: var(--nm-ok-border);
}

.nm-metric-chip[data-tone="ok"] .nm-metric-chip-val {
  color: var(--nm-ok);
}

.nm-metric-chip[data-tone="warn"] {
  background: var(--nm-warn-soft);
  border-color: var(--nm-warn-border);
}

.nm-metric-chip[data-tone="warn"] .nm-metric-chip-val {
  color: var(--nm-warn);
}

.nm-metric-chip[data-tone="danger"] {
  background: var(--nm-danger-soft);
  border-color: var(--nm-danger-border);
}

.nm-metric-chip[data-tone="danger"] .nm-metric-chip-val {
  color: var(--nm-danger);
}

.nm-metric-chip[data-tone="info"] {
  background: var(--nm-info-soft);
  border-color: var(--nm-info-border);
}

.nm-metric-chip[data-tone="info"] .nm-metric-chip-val {
  color: var(--nm-info);
}

.nm-metric-chip[data-tone="accent"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
}

.nm-metric-chip[data-tone="accent"] .nm-metric-chip-val {
  color: var(--nm-primary-text);
}

/* ── Gráficos SVG puros (Sparkline, AreaChart, BarList) ──────────────────── */
.nm-sparkline {
  display: block;
  overflow: visible;
}

.nm-area-chart {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: var(--nm-space-2);
  min-width: 0;
}

.nm-area-chart-svg {
  width: 100%;
  height: auto;
  display: block;
  overflow: visible;
}

.nm-area-chart-axis {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 10.5px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

.nm-bar-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  min-width: 0;
}

.nm-bar-list-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.nm-bar-list-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--nm-space-2);
  font-size: 12px;
  min-width: 0;
}

.nm-bar-list-label {
  color: var(--nm-fg);
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nm-bar-list-val {
  color: var(--nm-fg-secondary);
  font-variant-numeric: tabular-nums;
  font-size: 11.5px;
  font-weight: 600;
  flex-shrink: 0;
}

/* ── EmptyState & Skeleton ───────────────────────────────────────────────── */
.nm-empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: var(--nm-space-2);
  padding: 28px 20px;
  border-radius: var(--nm-radius-card);
  border: 1px dashed var(--nm-border-strong);
  background: var(--nm-inset);
}

.nm-empty-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--nm-radius-control);
  background: var(--nm-surface);
  border: 1px solid var(--nm-border);
  color: var(--nm-muted);
}

.nm-empty-title {
  margin: 0;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--nm-fg);
}

.nm-empty-desc {
  margin: 0;
  max-width: 380px;
  font-size: 12px;
  line-height: 1.45;
  color: var(--nm-muted);
}

@keyframes nm-shimmer {
  0% { opacity: 0.45; }
  50% { opacity: 0.85; }
  100% { opacity: 0.45; }
}

.nm-skeleton {
  display: block;
  background: var(--nm-surface);
  border-radius: 8px;
  animation: nm-shimmer 1.4s ease-in-out infinite;
}

/* ── Controles & Tabelas ─────────────────────────────────────────────────── */
.nm-bar-track {
  height: 5px;
  border-radius: var(--nm-radius-pill);
  background: var(--nm-surface);
  overflow: hidden;
}

.nm-bar-fill {
  height: 100%;
  border-radius: var(--nm-radius-pill);
  background: var(--nm-primary);
  transition: width 0.25s ease;
}

.nm-segmented {
  display: inline-flex;
  align-items: center;
  flex-wrap: nowrap;
  overflow-x: auto;
  scrollbar-width: none;
  gap: 2px;
  padding: 2px;
  border-radius: var(--nm-radius-control);
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  max-width: 100%;
}

.nm-segmented::-webkit-scrollbar {
  display: none;
}

.nm-seg-btn {
  padding: 5px 11px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--nm-muted);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, color 0.12s ease;
}

.nm-seg-btn:hover {
  color: var(--nm-fg);
}

.nm-seg-btn[data-active="true"] {
  background: var(--nm-selected);
  color: var(--nm-fg);
  font-weight: 600;
}

.nm-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid var(--nm-border);
  background: var(--nm-surface);
  color: var(--nm-fg);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease, opacity 0.12s ease;
}

.nm-btn:hover:not(:disabled) {
  background: var(--nm-surface-hover);
  border-color: var(--nm-border-strong);
}

.nm-btn[data-variant="primary"] {
  background: var(--nm-primary);
  border-color: var(--nm-primary);
  color: var(--nm-primary-fg);
  font-weight: 600;
}

.nm-btn[data-variant="primary"]:hover:not(:disabled) {
  background: var(--nm-primary-hover);
  border-color: var(--nm-primary-hover);
  color: var(--nm-primary-fg);
}

.nm-btn[data-variant="primary"]:active:not(:disabled) {
  background: var(--nm-primary-pressed);
  border-color: var(--nm-primary-pressed);
  color: var(--nm-primary-fg);
}

.nm-btn[data-variant="soft"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
  color: var(--nm-primary-text);
  font-weight: 600;
}

.nm-btn[data-variant="ghost"] {
  background: transparent;
  border-color: transparent;
  color: var(--nm-muted);
}

.nm-btn[data-variant="ghost"]:hover:not(:disabled) {
  background: var(--nm-surface);
  color: var(--nm-fg);
}

.nm-btn[data-variant="danger"] {
  background: var(--nm-danger-soft);
  border-color: var(--nm-danger-border);
  color: var(--nm-danger);
}

.nm-btn:disabled {
  opacity: 0.48;
  cursor: not-allowed;
}

.nm-input, .nm-select {
  border-radius: 8px;
  background: var(--nm-inset);
  border: 1px solid var(--nm-border);
  color: var(--nm-fg);
  font-size: 12px;
  padding: 5px 10px;
  outline: none;
  transition: border-color 0.12s ease;
}

.nm-input:focus, .nm-select:focus {
  border-color: var(--nm-primary-border);
}

.nm-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: var(--nm-radius-pill);
  font-size: 11.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  border: 1px solid var(--nm-border);
  background: var(--nm-surface);
  color: var(--nm-fg-secondary);
  white-space: nowrap;
}

.nm-pill[data-tone="accent"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
  color: var(--nm-primary-text);
}

.nm-pill[data-tone="ok"] {
  background: var(--nm-ok-soft);
  border-color: var(--nm-ok-border);
  color: var(--nm-ok);
}

.nm-pill[data-tone="warn"] {
  background: var(--nm-warn-soft);
  border-color: var(--nm-warn-border);
  color: var(--nm-warn);
}

.nm-pill[data-tone="danger"] {
  background: var(--nm-danger-soft);
  border-color: var(--nm-danger-border);
  color: var(--nm-danger);
}

.nm-pill[data-tone="info"] {
  background: var(--nm-info-soft);
  border-color: var(--nm-info-border);
  color: var(--nm-info);
}

.nm-list-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 14px;
  border-top: 1px solid var(--nm-border);
  transition: background 0.12s ease;
}

.nm-list-row:first-child {
  border-top: none;
}

.nm-list-row:hover {
  background: var(--nm-surface);
}

.nm-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.nm-table th {
  text-align: left;
  padding: 9px 12px;
  font-size: 12px;
  font-weight: 500;
  color: var(--nm-muted);
  border-bottom: 1px solid var(--nm-border);
}

.nm-table td {
  padding: 8px 12px;
  border-bottom: 1px solid var(--nm-border);
}

.nm-table tbody tr:last-child td {
  border-bottom: none;
}

.nm-table tbody tr:hover {
  background: var(--nm-surface);
}

.nm-check {
  cursor: pointer;
  accent-color: var(--nm-primary);
  width: 14px;
  height: 14px;
}

.nm-mode-group {
  display: inline-flex;
  align-items: center;
  border-radius: 7px;
  border: 1px solid var(--nm-border);
  background: var(--nm-inset);
  padding: 2px;
  gap: 2px;
}

.nm-mode-btn {
  border: none;
  background: transparent;
  color: var(--nm-muted);
  font-size: 10.5px;
  font-weight: 500;
  padding: 2px 7px;
  border-radius: 5px;
  cursor: pointer;
  transition: background 0.12s ease, color 0.12s ease;
}

.nm-mode-btn:hover {
  color: var(--nm-fg);
}

.nm-mode-btn[data-active="auto"] {
  background: var(--nm-ok-soft);
  color: var(--nm-ok);
  font-weight: 600;
}

.nm-mode-btn[data-active="vip"] {
  background: var(--nm-warn-soft);
  color: var(--nm-warn);
  font-weight: 600;
}

.nm-mode-btn[data-active="blocked"] {
  background: var(--nm-danger-soft);
  color: var(--nm-danger);
  font-weight: 600;
}

/* ── Dev Showcase (Vitrine) ──────────────────────────────────────────────── */
.nm-showcase-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--nm-gutter);
  padding: 12px 16px;
  border-radius: var(--nm-radius-card);
  border: 1px solid var(--nm-warn-border);
  background: var(--nm-warn-soft);
  color: var(--nm-fg);
  font-size: 12px;
}

.nm-showcase-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: var(--nm-gutter);
}

.nm-mono { font-family: var(--nm-font-mono); }
.nm-num { font-variant-numeric: tabular-nums; }

/* ── Responsividade até 360px com scroll interno ─────────────────────────── */
@media (max-width: 640px) {
  .nm-container {
    padding: 12px 12px 32px;
  }
  .nm-shell-header-row {
    align-items: flex-start;
  }
  .nm-kpi-grid,
  .nm-showcase-grid {
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  }
}

@media (max-width: 420px) {
  .nm-container {
    padding: 10px 10px 28px;
    gap: 10px;
  }
  .nm-kpi-grid,
  .nm-showcase-grid {
    grid-template-columns: 1fr;
  }
  .nm-kpi-val {
    font-size: 18px;
  }
  .nm-seg-btn {
    padding: 5px 8px;
    font-size: 11.5px;
  }
}
`;
const GOOSE_MAX_MODELS_PER_GROUP = 40;
function selectTopGooseModelsByGroup(params) {
  var _a;
  const limit = Math.max(1, params.limit ?? GOOSE_MAX_MODELS_PER_GROUP);
  const usageByModel = params.usageByModel || {};
  const liveProbes = params.liveProbes || {};
  const policy = loadSavedRoutingPolicy();
  const effectiveGroups = params.groups && Object.keys(params.groups).length > 0 ? params.groups : getActiveGroupsMap();
  const normalizedProbes = {};
  for (const [mid, p] of Object.entries(liveProbes)) {
    if ((p == null ? void 0 : p.status) === "ok" || (p == null ? void 0 : p.status) === "error") {
      normalizedProbes[mid] = { status: p.status, latency: p.latency, errorMsg: p.errorMsg };
    }
  }
  const snap = buildModelRankingSnapshot({
    catalogModels: params.catalogModels || [],
    groups: effectiveGroups,
    usageByModel,
    usageSampleSize: params.usageSampleSize || 0,
    liveProbes: normalizedProbes,
    tier: "geral",
    avoidFree: !policy.forceFree,
    policy
  });
  const rankScoreByModel = /* @__PURE__ */ new Map();
  const callsByModel = /* @__PURE__ */ new Map();
  for (const row of snap.models || []) {
    if (row == null ? void 0 : row.model) {
      rankScoreByModel.set(row.model, typeof row.score === "number" ? row.score : 0);
      callsByModel.set(row.model, typeof row.calls === "number" ? row.calls : 0);
    }
  }
  const out = {};
  for (const [pid, rawList] of Object.entries(params.groupModelsMap)) {
    const unique = Array.from(new Set((rawList || []).filter(Boolean)));
    const defModel = (_a = effectiveGroups[pid]) == null ? void 0 : _a.defaultModel;
    const scored = unique.map((mid) => {
      var _a2;
      const low = mid.toLowerCase();
      const probe = normalizedProbes[mid];
      const calls = callsByModel.get(mid) ?? Number(((_a2 = usageByModel[mid]) == null ? void 0 : _a2.calls) || 0);
      const fallbackScore = scoreModelForTier(mid, "tier2_balanced");
      const baseRank = rankScoreByModel.get(mid) ?? fallbackScore.capability + fallbackScore.tierMatch;
      const isFree = low.includes(":free") || low.includes("-free") || low.endsWith("free");
      let priority = baseRank;
      if (defModel && mid === defModel) priority += 80;
      if ((probe == null ? void 0 : probe.status) === "ok") priority += 200;
      else if ((probe == null ? void 0 : probe.status) === "error") priority -= 150;
      if (calls > 0) priority += Math.min(60, Math.log10(calls + 1) * 20);
      if (isFree && !policy.forceFree) priority -= 40;
      return { mid, priority, calls };
    });
    scored.sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      if (b.calls !== a.calls) return b.calls - a.calls;
      return a.mid.localeCompare(b.mid);
    });
    out[pid] = scored.slice(0, limit).map((s) => s.mid);
  }
  return out;
}
const GOOSE_SECRETS_MERGE_PY = `
def _parse_yaml_scalar(raw_val):
    s = raw_val.strip()
    if not s:
        return ""
    if s[0] == '"':
        out = []
        esc = False
        for ch in s[1:]:
            if esc:
                out.append(ch)
                esc = False
            elif ch == '\\\\':
                esc = True
            elif ch == '"':
                break
            else:
                out.append(ch)
        return "".join(out)
    if s[0] == "'":
        end = s.find("'", 1)
        return s[1:end] if end != -1 else s[1:]
    idx = s.find(" #")
    if idx != -1:
        s = s[:idx].rstrip()
    return s

def _format_yaml_value(val):
    s = str(val)
    needs_quote = any(c in s for c in ["#", ":", "'", '"', "\\n", "\\r"]) or s.startswith((" ", "-", "?", "!", "*", "&", "{", "[")) or s.endswith(" ")
    return json.dumps(s, ensure_ascii=False) if needs_quote else s

def merge_goose_secrets(path, updates):
    try:
        import yaml
        data = {}
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                loaded = yaml.safe_load(f)
            if isinstance(loaded, dict):
                data = loaded
        for k, v in updates.items():
            if v:
                data[k] = v
        dumped = yaml.safe_dump(data, sort_keys=False, default_flow_style=False, allow_unicode=True)
        write_private(path, dumped)
        return {str(k): str(v) for k, v in data.items() if v is not None}
    except Exception:
        # Fallback preservando comentários, linhas desconhecidas, aspas e '#' em valores
        raw_lines = []
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                raw_lines = f.readlines()
        parsed = {}
        seen = set()
        out_lines = []
        for line in raw_lines:
            stripped = line.strip()
            if not stripped or stripped.startswith("#"): 
                out_lines.append(line)
                continue
            if ":" in line:
                k_part, v_part = line.split(":", 1)
                k = k_part.strip()
                if k and not k.startswith("-") and " " not in k:
                    if k in updates and updates[k]:
                        out_lines.append(f"{k}: {_format_yaml_value(updates[k])}\\n")
                        parsed[k] = str(updates[k])
                        seen.add(k)
                    else:
                        out_lines.append(line)
                        parsed[k] = _parse_yaml_scalar(v_part)
                        seen.add(k)
                    continue
            out_lines.append(line)
        for k, v in updates.items():
            if v and k not in seen:
                if out_lines and not out_lines[-1].endswith("\\n"):
                    out_lines[-1] = out_lines[-1] + "\\n"
                out_lines.append(f"{k}: {_format_yaml_value(v)}\\n")
                parsed[k] = str(v)
        write_private(path, "".join(out_lines))
        return parsed
`;
const SVG_ICONS = {
  // Official Brand Logos
  openai: (props = {}) => props.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "currentColor", width: 18, height: 18, ...props },
    props.h("path", {
      d: "M22.28 12.06a5.53 5.53 0 0 0-.47-2.92 5.58 5.58 0 0 0-3.32-2.88 5.6 5.6 0 0 0-1.63-.24 5.57 5.57 0 0 0-4.04 1.76l-.42.48-1.78-1.03a5.57 5.57 0 0 0-5.74.52 5.57 5.57 0 0 0-2.3 4.88 5.54 5.54 0 0 0 .46 2.92 5.57 5.57 0 0 0 3.32 2.88c.52.16 1.07.24 1.63.24a5.58 5.58 0 0 0 4.04-1.76l.42-.48 1.78 1.03a5.57 5.57 0 0 0 5.74-.52 5.58 5.58 0 0 0 2.3-4.89zM12 13.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"
    })
  ),
  claude: (props = {}) => props.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "currentColor", width: 18, height: 18, ...props },
    props.h("path", {
      d: "M13.5 2h-3l-.8 7.2L3.5 6 2 8.6l6.6 3.4L2 15.4 3.5 18l6.2-3.2.8 7.2h3l.8-7.2 6.2 3.2 1.5-2.6-6.6-3.4 6.6-3.4-1.5-2.6-6.2 3.2-.8-7.2z"
    })
  ),
  gemini: (props = {}) => props.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "currentColor", width: 18, height: 18, ...props },
    props.h("path", {
      d: "M12 2C12 7.52 7.52 12 2 12c5.48 0 10 4.48 10 10 0-5.52 4.48-10 10-10-5.52 0-10-4.48-10-10z"
    })
  ),
  grok: (props = {}) => props.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "currentColor", width: 18, height: 18, ...props },
    props.h("path", {
      d: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
    })
  ),
  generic: (props = {}) => props.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 18, height: 18, ...props },
    props.h("polygon", { points: "12 2 2 7 12 12 22 7 12 2" }),
    props.h("polyline", { points: "2 17 12 22 22 17" }),
    props.h("polyline", { points: "2 12 12 17 22 12" })
  ),
  // Minimalist Functional Icons (Buzz UI Standard)
  dashboard: (props = {}) => props.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...props },
    props.h("rect", { x: 3, y: 3, width: 7, height: 7, rx: 1 }),
    props.h("rect", { x: 14, y: 3, width: 7, height: 7, rx: 1 }),
    props.h("rect", { x: 14, y: 14, width: 7, height: 7, rx: 1 }),
    props.h("rect", { x: 3, y: 14, width: 7, height: 7, rx: 1 })
  ),
  sync: (props = {}) => props.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...props },
    props.h("path", { d: "M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" })
  ),
  pull: (props = {}) => props.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...props },
    props.h("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }),
    props.h("polyline", { points: "7 10 12 15 17 10" }),
    props.h("line", { x1: 12, y1: 15, x2: 12, y2: 3 })
  ),
  search: (props = {}) => props.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...props },
    props.h("circle", { cx: 11, cy: 11, r: 8 }),
    props.h("line", { x1: 21, y1: 21, x2: 16.65, y2: 16.65 })
  ),
  check: (props = {}) => props.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...props },
    props.h("polyline", { points: "20 6 9 17 4 12" })
  ),
  cross: (props = {}) => props.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...props },
    props.h("line", { x1: 18, y1: 6, x2: 6, y2: 18 }),
    props.h("line", { x1: 6, y1: 6, x2: 18, y2: 18 })
  ),
  chevronLeft: (props = {}) => props.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...props },
    props.h("polyline", { points: "15 18 9 12 15 6" })
  ),
  chevronRight: (props = {}) => props.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...props },
    props.h("polyline", { points: "9 18 15 12 9 6" })
  ),
  external: (props = {}) => props.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...props },
    props.h("path", { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" }),
    props.h("polyline", { points: "15 3 21 3 21 9" }),
    props.h("line", { x1: 10, y1: 14, x2: 21, y2: 3 })
  ),
  copy: (props = {}) => props.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...props },
    props.h("rect", { x: 9, y: 9, width: 13, height: 13, rx: 2, ry: 2 }),
    props.h("path", { d: "M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" })
  ),
  plug: (props = {}) => props.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...props },
    props.h("path", { d: "M12 2v6m0 8v6M5 9h14M7 9v4a5 5 0 0 0 10 0V9" })
  ),
  shield: (props = {}) => props.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...props },
    props.h("path", { d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" })
  ),
  pulse: (props = {}) => props.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...props },
    props.h("polyline", { points: "22 12 18 12 15 21 9 3 6 12 2 12" })
  ),
  wallet: (props = {}) => props.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...props },
    props.h("rect", { x: 2, y: 4, width: 20, height: 16, rx: 2 }),
    props.h("line", { x1: 2, y1: 10, x2: 22, y2: 10 })
  ),
  sparkles: (props = {}) => props.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...props },
    props.h("path", { d: "m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" })
  ),
  user: (props = {}) => props.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 15, height: 15, ...props },
    props.h("path", { d: "M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" }),
    props.h("circle", { cx: 12, cy: 7, r: 4 })
  ),
  filter: (props = {}) => props.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...props },
    props.h("polygon", { points: "22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" })
  ),
  power: (props = {}) => props.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...props },
    props.h("path", { d: "M18.36 6.64a9 9 0 1 1-12.73 0" }),
    props.h("line", { x1: 12, y1: 2, x2: 12, y2: 12 })
  )
};
const inject = ["react", "pages", "settingsCards", "host", "agents", "decisions", "navigation", "notifications", "shortcuts", "relay"];
const ICON = "data:image/svg+xml;base64," + btoa(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18V6l14 12V6"/><circle cx="5" cy="6" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="18" r="1.5" fill="currentColor" stroke="none"/></svg>'
);
const CANONICAL_GROUPS = {
  nexusmind_openai: {
    id: "nexusmind_openai",
    platformKey: "openai",
    groupName: "Saldo OpenAI",
    displayName: "NexusMind OpenAI",
    defaultKey: "",
    defaultModel: "gpt-6.1-terra",
    defaultCtx: 131072,
    defaultOut: 8192,
    accentColor: "#10a37f",
    logoKey: "openai"
  },
  nexusmind_anthropic: {
    id: "nexusmind_anthropic",
    platformKey: "anthropic",
    groupName: "Saldo Claude",
    displayName: "NexusMind Anthropic",
    defaultKey: "",
    defaultModel: "claude-sonnet-4-6",
    defaultCtx: 2e5,
    defaultOut: 8192,
    accentColor: "#d97706",
    logoKey: "claude"
  },
  nexusmind_antigravity: {
    id: "nexusmind_antigravity",
    platformKey: "antigravity",
    groupName: "Antigravity-Saldo",
    displayName: "NexusMind Anti-Gravity",
    defaultKey: "",
    defaultModel: "gemini-2.5-flash",
    defaultCtx: 1048576,
    defaultOut: 65536,
    accentColor: "#0284c7",
    logoKey: "gemini"
  },
  nexusmind_grok: {
    id: "nexusmind_grok",
    platformKey: "grok",
    groupName: "Grok",
    displayName: "NexusMind Grok",
    defaultKey: "",
    defaultModel: "grok-4.5",
    defaultCtx: 131072,
    defaultOut: 8192,
    accentColor: "#a855f7",
    logoKey: "grok"
  }
};
const NEXUSMIND_AUTH_JSON_PATHS = [
  "/Users/heltonfraga/.buzz/.pi/auth.json",
  "~/.buzz/.pi/auth.json",
  "/Users/heltonfraga/.buzz/.pi/agent/auth.json",
  "~/.buzz/.pi/agent/auth.json"
];
let _spawnedAuthCache = null;
async function resolveGroupKey(ctx, grupo) {
  var _a, _b, _c;
  if (!grupo) return "";
  if (typeof ((_a = ctx == null ? void 0 : ctx.host) == null ? void 0 : _a.readFile) === "function") {
    for (const p of NEXUSMIND_AUTH_JSON_PATHS) {
      try {
        const raw = await ctx.host.readFile(p);
        if (!raw) continue;
        const text = typeof raw === "string" ? raw : new TextDecoder().decode(raw);
        const data = JSON.parse(text);
        const entry = data == null ? void 0 : data[grupo];
        const key = entry && typeof entry.key === "string" ? entry.key : "";
        if (key) return key;
      } catch {
      }
    }
  }
  if (typeof ((_b = ctx == null ? void 0 : ctx.host) == null ? void 0 : _b.spawn) === "function") {
    try {
      const now = Date.now();
      if (!_spawnedAuthCache || now - _spawnedAuthCache.ts > 6e4) {
        const py = [
          "import os, json",
          "for p in [os.path.expanduser('~/.buzz/.pi/auth.json'), os.path.expanduser('~/.buzz/.pi/agent/auth.json')]:",
          "  if os.path.exists(p):",
          "    try:",
          "      print(open(p, 'r', encoding='utf-8').read())",
          "      break",
          "    except Exception: pass"
        ].join("\n");
        let stdout = "";
        const proc = await ctx.host.spawn("python", {
          args: [py],
          onStdout: (chunk) => {
            stdout += chunk;
          }
        });
        await proc.exited;
        const parsed = stdout.trim() ? JSON.parse(stdout.trim()) : null;
        if (parsed && typeof parsed === "object") {
          _spawnedAuthCache = { ts: now, data: parsed };
        }
      }
      const entry = (_c = _spawnedAuthCache == null ? void 0 : _spawnedAuthCache.data) == null ? void 0 : _c[grupo];
      const key = entry && typeof entry.key === "string" ? entry.key : "";
      if (key) return key;
    } catch {
    }
  }
  return "";
}
let _liveAccountGroups = getOfflineFallbackGroups();
function getActiveAccountGroups() {
  return _liveAccountGroups;
}
function getActiveGroupsMap() {
  return accountGroupsToMap(_liveAccountGroups);
}
function setActiveAccountGroups(groups) {
  if (!Array.isArray(groups) || groups.length === 0) return;
  _liveAccountGroups = groups;
  for (const g of groups) {
    const canon = CANONICAL_GROUPS[g.id];
    if (canon && g.defaultKey) {
      canon.defaultKey = g.defaultKey;
    }
  }
}
async function readAllLocalGroupKeys(ctx) {
  var _a, _b;
  const out = {};
  if (typeof ((_a = ctx == null ? void 0 : ctx.host) == null ? void 0 : _a.readFile) === "function") {
    for (const p of NEXUSMIND_AUTH_JSON_PATHS) {
      try {
        const raw = await ctx.host.readFile(p);
        if (!raw) continue;
        const text = typeof raw === "string" ? raw : new TextDecoder().decode(raw);
        const data = JSON.parse(text);
        if (data && typeof data === "object") {
          for (const [k, v] of Object.entries(data)) {
            const key = v && typeof v.key === "string" ? v.key : "";
            if (key && !out[k]) out[k] = key;
          }
        }
      } catch {
      }
    }
  }
  if (Object.keys(out).length === 0 && typeof ((_b = ctx == null ? void 0 : ctx.host) == null ? void 0 : _b.spawn) === "function") {
    try {
      await resolveGroupKey(ctx, "nexusmind_openai");
      if (_spawnedAuthCache == null ? void 0 : _spawnedAuthCache.data) {
        for (const [k, v] of Object.entries(_spawnedAuthCache.data)) {
          const key = v && typeof v.key === "string" ? v.key : "";
          if (key && !out[k]) out[k] = key;
        }
      }
    } catch {
    }
  }
  return out;
}
async function hydrateCanonicalGroupKeys(ctx) {
  const localKeys = await readAllLocalGroupKeys(ctx).catch(() => ({}));
  for (const g of Object.values(CANONICAL_GROUPS)) {
    try {
      g.defaultKey = localKeys[g.id] || await resolveGroupKey(ctx, g.id);
    } catch {
    }
  }
  _liveAccountGroups = _liveAccountGroups.map((g) => {
    const k = localKeys[g.id] || g.defaultKey;
    return k && k !== g.defaultKey ? { ...g, defaultKey: k, hasActiveKey: true, enabled: true, disabledReason: null } : g;
  });
}
const ANTHROPIC_ONLY_CLAUDE = /* @__PURE__ */ new Set([
  "claude-fable-5-2",
  "claude-haiku-4-5-20251001",
  "claude-haiku-5-5",
  "claude-mythos-5-2",
  "claude-opus-4-5-20251101",
  "claude-opus-5",
  "claude-sonnet-4-5-20250929",
  "claude-sonnet-5"
]);
const ANTIGRAVITY_ONLY_CLAUDE = /* @__PURE__ */ new Set([
  "claude-opus-4-5-thinking",
  "claude-opus-4-6-thinking",
  "claude-opus-5-5-high",
  "claude-opus-5-5-low",
  "claude-opus-5-5-medium",
  "claude-sonnet-4-5-thinking",
  "claude-sonnet-5-5-high",
  "claude-sonnet-5-5-low",
  "claude-sonnet-5-5-medium"
]);
function getModelGroups(m, activeGroups) {
  if (!m) return [];
  if (Array.isArray(m.groups) && m.groups.length > 0) return m.groups;
  const rawId = typeof m === "string" ? m : m.id || "";
  const mid = rawId.toLowerCase();
  if (!mid) return [];
  const knownGroups = activeGroups || getActiveGroupsMap();
  const groups = [];
  if (mid.includes("grok")) {
    groups.push("nexusmind_grok");
  }
  if (mid.includes("gemini")) {
    const geminiGroup = Object.values(knownGroups).find(
      (g) => (g == null ? void 0 : g.platformKey) === "gemini" || (g == null ? void 0 : g.id) === "nexusmind_gemini"
    );
    if (geminiGroup && !groups.includes(geminiGroup.id)) {
      groups.push(geminiGroup.id);
    }
    if (!groups.includes("nexusmind_antigravity")) {
      groups.push("nexusmind_antigravity");
    }
  }
  if (mid.includes("antigravity") || mid.includes("tab_flash") || mid.includes("gpt-oss") || mid.includes("imagen")) {
    if (!groups.includes("nexusmind_antigravity")) {
      groups.push("nexusmind_antigravity");
    }
  }
  if (mid.includes("claude")) {
    if (ANTIGRAVITY_ONLY_CLAUDE.has(rawId) || mid.includes("thinking") || mid.includes("-high") || mid.includes("-low") || mid.includes("-medium")) {
      if (!groups.includes("nexusmind_antigravity")) {
        groups.push("nexusmind_antigravity");
      }
    } else if (ANTHROPIC_ONLY_CLAUDE.has(rawId) || mid.includes("2025") || mid.includes("mythos")) {
      if (!groups.includes("nexusmind_anthropic")) {
        groups.push("nexusmind_anthropic");
      }
    } else {
      if (!groups.includes("nexusmind_anthropic")) {
        groups.push("nexusmind_anthropic");
      }
      if (!groups.includes("nexusmind_antigravity")) {
        groups.push("nexusmind_antigravity");
      }
    }
  }
  if (mid.includes("mistral") || mid.includes("stepfun") || mid.includes("nvidia") || mid.includes("gemma") || mid.includes("nemotron") || mid.includes("glimmer") || mid.includes("poolside") || mid.includes("luna") || mid.includes("gpt-6") || mid.includes("ising") || mid.includes("riva") || mid.includes("muse") || mid.includes("laguna")) {
    if (!groups.includes("nexusmind_openai")) {
      groups.push("nexusmind_openai");
    }
  }
  if (groups.length === 0) {
    groups.push("nexusmind_openai");
  }
  return groups;
}
const OFFICIAL_ENDPOINTS = [
  {
    id: "default",
    label: "Endpoints da API",
    tag: "Padrão",
    tagColor: "#10b981",
    url: "https://api.nexusmind.digital",
    desc: "Host raiz do gateway e healthcheck"
  },
  {
    id: "anthropic",
    label: "Anthropic API",
    tag: "Messages",
    tagColor: "#d97706",
    url: "https://api.nexusmind.digital",
    desc: "Endpoint nativo Anthropic Claude (/v1/messages)"
  },
  {
    id: "openai",
    label: "OpenAI-compatible API",
    tag: "v1",
    tagColor: "#3b82f6",
    url: "https://api.nexusmind.digital/v1",
    desc: "OpenAI, Codex, Grok, NIM (/v1/chat/completions)"
  },
  {
    id: "responses",
    label: "Responses API",
    tag: "Streaming",
    tagColor: "#8b5cf6",
    url: "https://api.nexusmind.digital/responses",
    desc: "OpenAI Responses API e WebSockets"
  },
  {
    id: "gemini",
    label: "Gemini Native API",
    tag: "v1beta",
    tagColor: "var(--accent-9)",
    url: GATEWAY_GEMINI_NATIVE_BASE_URL,
    desc: "Google GenAI SDK nativo (/v1beta/models)"
  },
  {
    id: "antigravity",
    label: "Antigravity Bridge",
    tag: "Contingência",
    tagColor: "#f59e0b",
    url: "https://api.nexusmind.digital/antigravity",
    desc: "Bridge Vertex AI de alta performance para Claude e Gemini"
  }
];
function apply(ctx) {
  var _a, _b, _c;
  const React = ctx.react;
  const h = React.createElement;
  void hydrateCanonicalGroupKeys(ctx);
  function NexusMindComponent({ isSettingsCard = false }) {
    const [mcpToken, setMcpToken] = React.useState(() => {
      try {
        localStorage.removeItem("nexusmind_mcp_token");
        return localStorage.getItem("nexusmind_connected") === "false" ? "" : "connected";
      } catch {
        return "connected";
      }
    });
    const [isConnected, setIsConnected] = React.useState(() => {
      try {
        const stored = localStorage.getItem("nexusmind_connected");
        if (stored === "false") return false;
        return true;
      } catch {
        return true;
      }
    });
    const [profileState, setProfileState] = React.useState(
      () => createInitialResourceState("/user/profile", "user_profile")
    );
    const [dashboardState, setDashboardState] = React.useState(
      () => createInitialResourceState("/usage/dashboard/stats", "dashboard_stats")
    );
    const [savedAccount, setSavedAccount] = React.useState(null);
    const profileData = profileState.data;
    dashboardState.data;
    const [authInFlight, setAuthInFlight] = React.useState(false);
    const [generatedAuthUrl, setGeneratedAuthUrl] = React.useState("");
    const [manualKeyInput, setManualKeyInput] = React.useState("");
    const [models, setModels] = React.useState(() => {
      try {
        const cached = localStorage.getItem("nexusmind_cached_models");
        return cached ? JSON.parse(cached) : [];
      } catch {
        return [];
      }
    });
    const [disabledModels, setDisabledModels] = React.useState(() => {
      try {
        const s = localStorage.getItem("nexusmind_disabled_models");
        return s ? JSON.parse(s) : [];
      } catch {
        return [];
      }
    });
    const [modelTests, setModelTests] = React.useState({});
    const [modelQualifications, setModelQualifications] = React.useState({});
    const [activeSection, setActiveSection] = React.useState(DEFAULT_WORKSPACE_SECTION);
    const [routerHealth, setRouterHealth] = React.useState(null);
    const hostUI = React.useMemo(() => resolveHostUI(ctx), [ctx]);
    const devShowcaseEnabled = React.useMemo(() => isDevShowcaseEnabled(), []);
    const [showGatewayDetails, setShowGatewayDetails] = React.useState(false);
    const [vipPolicy, setVipPolicy] = React.useState(() => loadVipPolicy());
    const [autopilotCfg, setAutopilotCfg] = React.useState(() => loadAutopilotConfig());
    const [quarantines, setQuarantines] = React.useState(() => loadQuarantines());
    const [qualityBench, setQualityBench] = React.useState(() => loadSavedQualityBench());
    const [failoverLog, setFailoverLog] = React.useState(() => loadFailoverLog());
    const [usageByModelCache, setUsageByModelCache] = React.useState({});
    const [usageSampleSizeCache, setUsageSampleSizeCache] = React.useState(0);
    const [agentUsageBySlug, setAgentUsageBySlug] = React.useState({});
    React.useRef(/* @__PURE__ */ new Set());
    const OverviewTab = React.useMemo(
      () => createOverviewTabComponent(ctx),
      []
    );
    const RoutingTab = React.useMemo(
      () => createRoutingTabComponent(ctx),
      []
    );
    const [accountGroupsState, setAccountGroupsState] = React.useState(() => ({
      status: "empty",
      data: getActiveAccountGroups(),
      fetched_at: null,
      source: "none",
      route: "/groups/available"
    }));
    const [catalogSnapshot, setCatalogSnapshot] = React.useState(
      () => getActiveCatalogSnapshot()
    );
    const [missingKeyDrafts, setMissingKeyDrafts] = React.useState({});
    const [savingLocalSecretGroup, setSavingLocalSecretGroup] = React.useState(null);
    const catalogService = React.useMemo(
      () => createModelCatalogService(ctx, {
        getToken: () => loadPersistedAccountToken(ctx),
        getLocalKeys: () => readAllLocalGroupKeys(ctx).catch(() => ({}))
      }),
      []
    );
    React.useEffect(() => {
      const unsubscribe = catalogService.subscribe((syncRes) => {
        if (syncRes.snapshot) {
          setCatalogSnapshot(syncRes.snapshot);
          if (syncRes.snapshot.groups.length > 0) {
            const mapped = catalogGroupsToAccountGroups(syncRes.snapshot.groups);
            setActiveAccountGroups(mapped);
            setAccountGroupsState({
              status: "live",
              data: mapped,
              fetched_at: syncRes.snapshot.synced_at,
              source: syncRes.snapshot.source === "cache" ? "cache" : "mcp",
              route: "user_get_model_catalog"
            });
          }
        }
        if (syncRes.banner) {
          setStatusMessage({ type: "success", text: syncRes.banner });
        }
      });
      if (isConnected) {
        catalogService.startAutoRefresh();
      } else {
        catalogService.stopAutoRefresh();
      }
      return () => {
        unsubscribe();
        catalogService.stopAutoRefresh();
      };
    }, [catalogService, isConnected]);
    const handleSaveGroupLocalSecret = async (providerId) => {
      const secret = String(missingKeyDrafts[providerId] || "").trim();
      if (!secret) {
        setStatusMessage({ type: "error", text: "Cole a chave sk-... do grupo antes de salvar." });
        return;
      }
      setSavingLocalSecretGroup(providerId);
      try {
        if (ctx.host && ctx.host.spawn) {
          const pyScript = `
import json, os, sys
provider_id = sys.argv[1]
secret = sys.argv[2]
auth_path = os.path.expanduser("~/.buzz/.pi/auth.json")
os.makedirs(os.path.dirname(auth_path), exist_ok=True)
data = {}
if os.path.exists(auth_path):
    try:
        with open(auth_path, "r", encoding="utf-8") as f:
            parsed = json.load(f)
            if isinstance(parsed, dict):
                data = parsed
    except Exception:
        data = {}
data[provider_id] = {"type": "api_key", "key": secret}
tmp_path = auth_path + ".tmp"
with open(tmp_path, "w", encoding="utf-8") as f:
    json.dump(data, f, indent=2)
os.chmod(tmp_path, 0o600)
os.replace(tmp_path, auth_path)
os.chmod(auth_path, 0o600)
`;
          await ctx.host.spawn("python", { args: [pyScript, providerId, secret] });
        }
        setMissingKeyDrafts((prev) => {
          const next = { ...prev };
          delete next[providerId];
          return next;
        });
        const syncRes = await catalogService.notifyKeyChanged();
        if (syncRes.banner) {
          setStatusMessage({ type: "success", text: syncRes.banner });
        } else {
          setStatusMessage({ type: "success", text: "Chave salva localmente e catálogo atualizado." });
        }
      } catch (err) {
        setStatusMessage({
          type: "error",
          text: `Erro ao salvar chave local: ${(err == null ? void 0 : err.message) || "falha desconhecida"}`
        });
      } finally {
        setSavingLocalSecretGroup(null);
      }
    };
    const activeGroups = React.useMemo(
      () => Array.isArray(accountGroupsState.data) && accountGroupsState.data.length > 0 ? accountGroupsState.data : getOfflineFallbackGroups(),
      [accountGroupsState.data]
    );
    const activeGroupsMap = React.useMemo(() => accountGroupsToMap(activeGroups), [activeGroups]);
    const isOfflineGroups = React.useMemo(() => activeGroups.some((g) => g.isOfflineFallback), [activeGroups]);
    const ModelRankingTab = React.useMemo(
      () => createModelRankingTabComponent(ctx, activeGroupsMap),
      [activeGroupsMap]
    );
    const LocalRouterTab = React.useMemo(
      () => createLocalRouterTabComponent(ctx),
      []
    );
    const NexusMindAgentsTab = React.useMemo(
      () => createNexusMindAgentsTabComponent(ctx, activeGroupsMap),
      [activeGroupsMap]
    );
    const AutopilotFailoverTab = React.useMemo(
      () => createAutopilotFailoverTabComponent(ctx, activeGroupsMap),
      [activeGroupsMap]
    );
    const DevShowcaseTab = React.useMemo(
      () => createDevShowcaseTabComponent(React),
      []
    );
    const QualityTab = React.useMemo(
      () => createQualityTabComponent(ctx),
      []
    );
    const UsageTab = React.useMemo(
      () => createUsageTabComponent(ctx),
      []
    );
    const ModelsTab = React.useMemo(
      () => createModelsTabComponent(ctx),
      []
    );
    React.useEffect(() => {
      if (!isConnected) return;
      getRouterHealth(ctx).then((res) => {
        if (res && typeof res === "object") {
          const openCount = Object.keys(res.open_circuits || {}).length + Object.keys(res.open_provider_circuits || {}).length;
          setRouterHealth({
            ok: Boolean(res.online),
            status: res.online ? "online" : "offline",
            openCircuits: openCount
          });
        }
      }).catch(() => {
      });
    }, [isConnected]);
    React.useEffect(() => {
      loadGatewayUsageByModel(ctx).then((u) => {
        setUsageByModelCache(u.byModel);
        setUsageSampleSizeCache(u.sampleSize);
      }).catch(() => {
      });
    }, [models.length]);
    React.useEffect(() => {
      if (!isConnected || activeSection !== "agents") return;
      let cancelled = false;
      (async () => {
        const tok = mcpToken && mcpToken !== "connected" ? mcpToken : await loadPersistedAccountToken(ctx).catch(() => null) || "";
        if (!tok || cancelled) return;
        const map = await loadAgentUsage30dFromMcp(ctx, { token: tok });
        if (!cancelled && map && typeof map === "object") {
          setAgentUsageBySlug(map);
        }
      })().catch(() => {
      });
      return () => {
        cancelled = true;
      };
    }, [isConnected, mcpToken, activeSection]);
    const liveRankingSnapshot = React.useMemo(() => {
      return buildModelRankingSnapshot({
        catalogModels: models,
        groups: activeGroupsMap,
        usageByModel: usageByModelCache,
        usageSampleSize: usageSampleSizeCache,
        liveProbes: modelTests,
        disabledModels,
        tier: "geral",
        policy: loadSavedRoutingPolicy(),
        vipPolicy,
        qualityBench,
        quarantines
      });
    }, [models, activeGroupsMap, usageByModelCache, usageSampleSizeCache, modelTests, disabledModels, vipPolicy, qualityBench, quarantines]);
    const handleUpdateVipPolicy = (next) => {
      setVipPolicy(next);
      void saveVipPolicy(ctx, next, disabledModels);
    };
    React.useEffect(() => {
      void saveVipPolicy(ctx, vipPolicy, disabledModels);
    }, [disabledModels]);
    const handleSetModelAccessMode = (modelId, mode) => {
      const next = setModelAccessMode(vipPolicy, modelId, mode);
      handleUpdateVipPolicy(next);
      if (mode !== "blocked" && disabledModels.includes(modelId)) {
        const nextDis = disabledModels.filter((id) => id !== modelId);
        setDisabledModels(nextDis);
        try {
          localStorage.setItem("nexusmind_disabled_models", JSON.stringify(nextDis));
        } catch {
        }
      }
      setStatusMessage({
        type: "info",
        text: mode === "vip" ? `${modelId} travado como VIP (exclusivo Iris e Conselho).` : mode === "blocked" ? `${modelId} bloqueado para roteamento automático.` : `${modelId} liberado no pool Auto dos agentes.`
      });
    };
    const handleQuickProtectVips = () => {
      const next = applyQuickVipPreset(vipPolicy, models);
      handleUpdateVipPolicy(next);
      setStatusMessage({
        type: "success",
        text: "Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + frontier reservados para Iris e Conselho."
      });
    };
    const handleToggleVipAgent = (agentName) => {
      const next = toggleVipAgent(vipPolicy, agentName);
      handleUpdateVipPolicy(next);
    };
    const handleFailoverAgent = async (agentKey, errorText, trigger = "manual") => {
      const evt = await executeAgentFailover(ctx, activeGroupsMap, {
        agentKeyOrName: agentKey,
        errorText,
        trigger,
        rankingSnapshot: liveRankingSnapshot,
        vipPolicy,
        qualityBench,
        disabledModels,
        wakeAfter: autopilotCfg.wakeOnFailover,
        notify: autopilotCfg.notifyOnFailover
      });
      setQuarantines(loadQuarantines());
      setFailoverLog(loadFailoverLog());
      setStatusMessage({
        type: evt.applied ? "success" : "error",
        text: evt.applied ? `Failover: ${evt.agentName} (${evt.fromModel || "anterior"} → ${evt.toModel})` : evt.note || `Não foi possível trocar ${evt.agentName}.`
      });
    };
    React.useEffect(() => {
      const onCompleted = (e) => {
        const evt = e == null ? void 0 : e.detail;
        setQuarantines(loadQuarantines());
        setFailoverLog(loadFailoverLog());
        if ((evt == null ? void 0 : evt.applied) && (evt == null ? void 0 : evt.agentName)) {
          setStatusMessage({
            type: "success",
            text: `Autopiloto: ${evt.agentName} (${evt.fromModel || "anterior"} → ${evt.toModel})`
          });
        }
      };
      try {
        if (typeof window !== "undefined" && window.addEventListener) {
          window.addEventListener("nexusmind.failover.completed", onCompleted);
        }
      } catch {
      }
      return () => {
        try {
          if (typeof window !== "undefined" && window.removeEventListener) {
            window.removeEventListener("nexusmind.failover.completed", onCompleted);
          }
        } catch {
        }
      };
    }, []);
    const buzzAgentsCount = React.useMemo(() => {
      var _a2, _b2;
      try {
        const snap = ((_b2 = (_a2 = ctx == null ? void 0 : ctx.agents) == null ? void 0 : _a2.snapshot) == null ? void 0 : _b2.call(_a2)) || {};
        const keys = /* @__PURE__ */ new Set();
        for (const list of [snap.agents, snap.running]) {
          if (!Array.isArray(list)) continue;
          for (const a of list) if (a == null ? void 0 : a.key) keys.add(String(a.key));
        }
        return keys.size;
      } catch {
        return 0;
      }
    }, [activeSection, models.length]);
    const [selectedGroupTab, setSelectedGroupTab] = React.useState("all");
    const [statusFilter, setStatusFilter] = React.useState("all");
    const [filterFree, setFilterFree] = React.useState(false);
    const [filterReasoning, setFilterReasoning] = React.useState(false);
    const [searchQuery, setSearchQuery] = React.useState("");
    const [pageSize, setPageSize] = React.useState(15);
    const [currentPage, setCurrentPage] = React.useState(1);
    const [loadingPull, setLoadingPull] = React.useState(false);
    const [loadingSync, setLoadingSync] = React.useState(false);
    const [statusMessage, setStatusMessage] = React.useState(null);
    const [lastSyncTime, setLastSyncTime] = React.useState(() => {
      try {
        return localStorage.getItem("nexusmind_last_sync_time") || "";
      } catch {
        return "";
      }
    });
    const [copiedEndpoint, setCopiedEndpoint] = React.useState(null);
    const fetchTelemetry = async (tokenToUse) => {
      var _a2, _b2, _c2, _d;
      let activeToken = tokenToUse.trim();
      if (!activeToken || activeToken === "connected") return;
      const sessionMgr = getAccountSessionManager(ctx);
      const localKeys = await readAllLocalGroupKeys(ctx).catch(() => ({}));
      const runFetch = async (tok) => {
        if (shouldUseMcp(tok)) {
          const mcp = createNexusMindMcpClient(ctx, {
            getToken: async () => await sessionMgr.getAccessToken() || tok,
            sessionManager: sessionMgr,
            userAgent: "BuzzDesktop/2.3"
          });
          const [profRes2, dashRes2, groupsRes2] = await Promise.all([
            mcp.getProfile(),
            mcp.getDashboard(),
            loadAccountGroups(ctx, {
              getToken: async () => await sessionMgr.getAccessToken() || tok,
              localKeys,
              preferMcp: true
            })
          ]);
          return { profRes: profRes2, dashRes: dashRes2, groupsRes: groupsRes2 };
        }
        const client = createNexusMindApiClient(ctx, {
          getToken: () => tok,
          userAgent: "BuzzDesktop/2.3"
        });
        const [profRes, dashRes, groupsRes] = await Promise.all([
          client.getUserProfile(),
          client.getDashboardStats(),
          loadAccountGroups(ctx, {
            getToken: () => tok,
            localKeys
          })
        ]);
        return { profRes, dashRes, groupsRes };
      };
      try {
        let { profRes, dashRes, groupsRes } = await runFetch(activeToken);
        if (!shouldUseMcp(activeToken)) {
          const got401 = ((_a2 = profRes.error) == null ? void 0 : _a2.http_status) === 401 || ((_b2 = dashRes.error) == null ? void 0 : _b2.http_status) === 401 || ((_c2 = groupsRes.error) == null ? void 0 : _c2.http_status) === 401;
          if (got401) {
            const renewed = await resolveLiveAccountToken(true).catch(() => null);
            if (renewed && renewed !== activeToken) {
              activeToken = renewed;
              setMcpToken(renewed);
              const retried = await runFetch(activeToken);
              profRes = retried.profRes;
              dashRes = retried.dashRes;
              groupsRes = retried.groupsRes;
            }
          }
        } else {
          const latestTok = await sessionMgr.getAccessToken().catch(() => null);
          if (latestTok && latestTok !== activeToken) {
            setMcpToken(latestTok);
          }
        }
        setProfileState(profRes);
        setDashboardState(dashRes);
        setAccountGroupsState(groupsRes);
        if (Array.isArray(groupsRes.data) && groupsRes.data.length > 0) {
          setActiveAccountGroups(groupsRes.data);
        }
        if (profRes.status === "live" && profRes.data) {
          const nextIdentity = {
            ...typeof profRes.data.id === "number" ? { id: profRes.data.id } : {},
            ...profRes.data.username ? { username: profRes.data.username } : {},
            ...profRes.data.email ? { email: profRes.data.email } : {}
          };
          if (nextIdentity.username || nextIdentity.email || nextIdentity.id !== void 0) {
            setSavedAccount((prev) => ({ ...prev || {}, ...nextIdentity }));
            void sessionMgr.saveAccountIdentity(profRes.data).catch(() => {
            });
          }
        }
        if (sessionMgr.getState().expired) {
          setStatusMessage({
            type: "error",
            text: SESSION_EXPIRED_MESSAGE
          });
        }
        if (dashRes.status === "live" && dashRes.data) {
          try {
            if ((_d = ctx.host) == null ? void 0 : _d.writeFile) {
              void ctx.host.writeFile(
                "~/.buzz/.scratch/nm_dashboard_live.json",
                JSON.stringify(
                  {
                    fetched_at: dashRes.fetched_at || (/* @__PURE__ */ new Date()).toISOString(),
                    ...dashRes.data
                  },
                  null,
                  2
                )
              );
            }
          } catch {
          }
        }
      } catch (err) {
        const msg = (err == null ? void 0 : err.message) ? String(err.message) : "falha inesperada ao consultar telemetria";
        setProfileState(
          (prev) => prev.data && prev.fetched_at ? { ...prev, status: "stale", error: { http_status: null, message: msg } } : { status: "error", data: null, fetched_at: null, source: "none", route: "/user/profile", error: { http_status: null, message: msg } }
        );
        setDashboardState(
          (prev) => prev.data && prev.fetched_at ? { ...prev, status: "stale", error: { http_status: null, message: msg } } : { status: "error", data: null, fetched_at: null, source: "none", route: "/usage/dashboard/stats", error: { http_status: null, message: msg } }
        );
      }
    };
    React.useEffect(() => {
      if (!isConnected) return;
      if (models.length === 0) {
        handlePullModelsFromNexusMind();
      }
      const sessionMgr = getAccountSessionManager(ctx);
      let cancelled = false;
      (async () => {
        const acc = await sessionMgr.getSavedAccount().catch(() => null);
        if (!cancelled && acc) {
          setSavedAccount(acc);
        }
        const res = await sessionMgr.getAccessTokenResult().catch(() => null);
        if (cancelled) return;
        if (res == null ? void 0 : res.account) {
          setSavedAccount(res.account);
        }
        if (res == null ? void 0 : res.expired) {
          setStatusMessage({ type: "error", text: SESSION_EXPIRED_MESSAGE });
          return;
        }
        const resolvedTok = (res == null ? void 0 : res.token) || (mcpToken && mcpToken !== "connected" ? mcpToken : null);
        if (resolvedTok) {
          setMcpToken(resolvedTok);
          fetchTelemetry(resolvedTok);
        }
      })().catch(() => {
      });
      return () => {
        cancelled = true;
      };
    }, [isConnected]);
    const handleStartOAuthFlow = async () => {
      setAuthInFlight(true);
      setStatusMessage({
        type: "info",
        text: "Iniciando processo de autorização PKCE seguro..."
      });
      try {
        if (ctx.host && ctx.host.spawn) {
          const launcher = `
import os, sys, subprocess
script_path = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/mcp_auth.py")
subprocess.run([sys.executable, script_path])
`;
          const proc = await ctx.host.spawn("python", {
            args: [launcher],
            onStdout: (chunk) => {
              const lines = chunk.split("\n");
              for (const line of lines) {
                if (!line.trim()) continue;
                try {
                  const ev = JSON.parse(line.trim());
                  if (ev.type === "auth_url_ready" && ev.auth_url) {
                    setGeneratedAuthUrl(ev.auth_url);
                    setStatusMessage({
                      type: "info",
                      text: "Navegador aberto! Complete o login no NexusMind para conectar."
                    });
                  } else if (ev.type === "authorized" && ev.token) {
                    setMcpToken(ev.token);
                    void getAccountSessionManager(ctx).syncAuthorizedSession({
                      access_token: ev.token,
                      source: "oauth_pkce"
                    });
                    localStorage.setItem("nexusmind_connected", "true");
                    setIsConnected(true);
                    setAuthInFlight(false);
                    setStatusMessage({
                      type: "success",
                      text: "Autenticação NexusMind concluída com sucesso! Cockpit conectado."
                    });
                    fetchTelemetry(ev.token);
                    void catalogService.notifyKeyChanged();
                  }
                } catch {
                }
              }
            }
          });
          proc.exited.then(async (code) => {
            setAuthInFlight(false);
            if (code === 0) {
              try {
                const sessionMgr = getAccountSessionManager(ctx);
                sessionMgr.reset();
                const res = await sessionMgr.getAccessTokenResult();
                if (res.account) setSavedAccount(res.account);
                if (res.token) {
                  setMcpToken(res.token);
                  try {
                    localStorage.removeItem("nexusmind_mcp_token");
                  } catch {
                  }
                  localStorage.setItem("nexusmind_connected", "true");
                  setIsConnected(true);
                  fetchTelemetry(res.token);
                  void catalogService.notifyKeyChanged();
                }
              } catch {
              }
            }
          });
        }
      } catch (err) {
        setAuthInFlight(false);
        setStatusMessage({
          type: "error",
          text: `Falha ao iniciar autenticação: ${err.message}`
        });
      }
    };
    const handleOpenInBrowser = async () => {
      const urlToOpen = generatedAuthUrl || "https://nexusmind.digital/oauth/mcp/authorize";
      if (!/^https?:\/\//i.test(urlToOpen)) return;
      try {
        if (ctx.host && ctx.host.spawn) {
          await ctx.host.spawn("open", { args: [urlToOpen] });
        }
      } catch {
        window.open(urlToOpen, "_blank");
      }
    };
    const handleCopyAuthUrl = async () => {
      const urlToCopy = generatedAuthUrl || "https://nexusmind.digital/oauth/mcp/authorize";
      try {
        await navigator.clipboard.writeText(urlToCopy);
        setStatusMessage({
          type: "success",
          text: "Link copiado para a área de transferência!"
        });
      } catch {
        setStatusMessage({
          type: "info",
          text: `Copie manualmente: ${urlToCopy}`
        });
      }
    };
    const handleManualKeyConnect = async () => {
      const key = manualKeyInput.trim();
      if (!key) {
        setStatusMessage({
          type: "error",
          text: "Por favor, insira sua API Key ou Token NexusMind."
        });
        return;
      }
      setMcpToken(key);
      await getAccountSessionManager(ctx).syncAuthorizedSession({
        access_token: key,
        source: "manual_key"
      });
      localStorage.setItem("nexusmind_connected", "true");
      setIsConnected(true);
      fetchTelemetry(key);
      void catalogService.notifyKeyChanged();
      setStatusMessage({
        type: "success",
        text: "Chave vinculada com sucesso e salva em sessão privada (0600)! Cockpit conectado."
      });
      if (models.length === 0) {
        handlePullModelsFromNexusMind();
      }
    };
    const handleDisconnect = () => {
      resetAccountSessionManager(ctx);
      setMcpToken("");
      setSavedAccount(null);
      setIsConnected(false);
      try {
        localStorage.setItem("nexusmind_connected", "false");
        localStorage.removeItem("nexusmind_mcp_token");
      } catch {
      }
      setStatusMessage({
        type: "info",
        text: "Desconectado do NexusMind Gateway."
      });
    };
    const handlePullModelsFromNexusMind = async () => {
      setLoadingPull(true);
      const localKeys = await readAllLocalGroupKeys(ctx).catch(() => ({}));
      const pullTargets = [];
      for (const grp of activeGroups) {
        const resolvedKey = grp.defaultKey || localKeys[grp.id] || await resolveGroupKey(ctx, grp.id);
        if (!resolvedKey) continue;
        pullTargets.push({
          gid: grp.id,
          key: resolvedKey,
          baseUrl: `${GATEWAY_OPENAI_BASE_URL}/models`
        });
      }
      setStatusMessage({
        type: "info",
        text: `Consultando catálogo de modelos em tempo real nos ${pullTargets.length} grupos ativos da conta...`
      });
      try {
        const aggregatedMap = /* @__PURE__ */ new Map();
        const promises = pullTargets.map(async ({ gid, key, baseUrl }) => {
          try {
            const res = await ctx.host.request({
              url: baseUrl,
              method: "GET",
              headers: {
                Authorization: `Bearer ${key}`,
                "User-Agent": "BuzzDesktop/2.3"
              },
              timeoutMs: 14e3
            });
            if (res.status === 200) {
              const body = JSON.parse(res.body);
              const raw = body.data || [];
              for (const m of raw) {
                const mid = m.id;
                if (!mid) continue;
                if (!aggregatedMap.has(mid)) {
                  aggregatedMap.set(mid, {
                    ...m,
                    groups: [gid],
                    primaryGroup: gid
                  });
                } else {
                  const existing = aggregatedMap.get(mid);
                  if (!existing.groups.includes(gid)) {
                    existing.groups.push(gid);
                  }
                }
              }
            }
          } catch (e) {
            console.warn(`Erro ao puxar grupo ${gid}:`, e);
          }
        });
        await Promise.all(promises);
        const sorted = Array.from(aggregatedMap.values()).sort(
          (a, b) => (a.id || "").localeCompare(b.id || "")
        );
        if (sorted.length > 0) {
          setModels(sorted);
          localStorage.setItem("nexusmind_cached_models", JSON.stringify(sorted));
          setStatusMessage({
            type: "success",
            text: `${sorted.length} modelos recuperados dos ${pullTargets.length} grupos ativos da conta com sucesso!`
          });
        } else {
          throw new Error("Nenhum modelo foi retornado pelos provedores ativos.");
        }
      } catch (err) {
        setStatusMessage({
          type: "error",
          text: `Erro ao buscar modelos do NexusMind: ${err.message}`
        });
      } finally {
        setLoadingPull(false);
      }
    };
    const pickTargetGroupForModel = (grps) => {
      var _a2, _b2;
      if (selectedGroupTab !== "all" && selectedGroupTab in activeGroupsMap && grps.includes(selectedGroupTab)) {
        return selectedGroupTab;
      }
      const enabledMatch = grps.find((gid) => {
        var _a3;
        return (_a3 = activeGroupsMap[gid]) == null ? void 0 : _a3.enabled;
      });
      if (enabledMatch) return enabledMatch;
      const anyMatch = grps.find((gid) => gid in activeGroupsMap);
      if (anyMatch) return anyMatch;
      return ((_a2 = activeGroups.find((g) => g.enabled)) == null ? void 0 : _a2.id) || ((_b2 = activeGroups[0]) == null ? void 0 : _b2.id) || "nexusmind_openai";
    };
    const handleTestSingleModel = async (mid) => {
      var _a2;
      if (isLocalRouterTierModel(mid)) {
        setModelTests((prev) => ({
          ...prev,
          [mid]: { status: "testing" }
        }));
        const res = await testRouterTier(ctx, mid);
        if (res.ok) {
          setModelTests((prev) => ({
            ...prev,
            [mid]: { status: "ok", latency: res.latencyMs }
          }));
        } else {
          setModelTests((prev) => ({
            ...prev,
            [mid]: {
              status: "error",
              errorMsg: res.error || `HTTP ${res.status || "ERR"}`,
              latency: res.latencyMs
            }
          }));
        }
        return;
      }
      const modelObj = models.find((m) => m.id === mid);
      const grps = getModelGroups(modelObj || mid, activeGroupsMap);
      const targetGroup = pickTargetGroupForModel(grps);
      const targetDef = activeGroupsMap[targetGroup];
      const keyToUse = (targetDef == null ? void 0 : targetDef.defaultKey) || await resolveGroupKey(ctx, targetGroup);
      const isAnthropic = (targetDef == null ? void 0 : targetDef.platformKey) === "anthropic" || targetGroup === "nexusmind_anthropic";
      const endpointUrl = isAnthropic ? `${GATEWAY_ANTHROPIC_BASE_URL}/v1/messages` : `${GATEWAY_OPENAI_BASE_URL}/chat/completions`;
      const reqHeaders = isAnthropic ? {
        "x-api-key": keyToUse,
        Authorization: `Bearer ${keyToUse}`,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
        "User-Agent": "BuzzDesktop/2.3"
      } : {
        Authorization: `Bearer ${keyToUse}`,
        "Content-Type": "application/json",
        "User-Agent": "BuzzDesktop/2.3"
      };
      setModelTests((prev) => ({
        ...prev,
        [mid]: { status: "testing" }
      }));
      const t0 = Date.now();
      try {
        const res = await ctx.host.request({
          url: endpointUrl,
          method: "POST",
          headers: reqHeaders,
          body: JSON.stringify({
            model: mid,
            messages: [{ role: "user", content: "oi" }],
            max_tokens: isAnthropic ? 16 : 5
          }),
          timeoutMs: 14e3
        });
        const latency = Date.now() - t0;
        if (res.status === 200) {
          setModelTests((prev) => ({
            ...prev,
            [mid]: { status: "ok", latency }
          }));
        } else {
          let errText = `Status ${res.status}`;
          try {
            const parsed = JSON.parse(res.body);
            const rawMsg = ((_a2 = parsed.error) == null ? void 0 : _a2.message) || parsed.message;
            if (rawMsg) errText = `HTTP ${res.status}: ${rawMsg}`;
          } catch {
          }
          setModelTests((prev) => ({
            ...prev,
            [mid]: { status: "error", errorMsg: errText, latency }
          }));
        }
      } catch (err) {
        const latency = Date.now() - t0;
        setModelTests((prev) => ({
          ...prev,
          [mid]: { status: "error", errorMsg: err.message, latency }
        }));
      }
    };
    const handleQualifySingleModel = async (mid) => {
      const modelObj = models.find((m) => m.id === mid);
      const grps = getModelGroups(modelObj || mid, activeGroupsMap);
      const targetGroup = pickTargetGroupForModel(grps);
      setModelQualifications((prev) => ({
        ...prev,
        [mid]: { status: "testing" }
      }));
      const res = await qualifyModelForTier(ctx, mid, targetGroup);
      if (res.ok && res.evalApproved) {
        setModelQualifications((prev) => ({
          ...prev,
          [mid]: {
            status: "approved",
            score: res.evalScore,
            latencyMs: res.latencyMs,
            qualifiedTiers: res.qualifiedTiers,
            error: null
          }
        }));
        setModelTests((prev) => ({
          ...prev,
          [mid]: { status: "ok", latency: res.latencyMs ?? void 0 }
        }));
        const tiersTxt = res.qualifiedTiers.length > 0 ? ` Entrou nos Tiers: ${res.qualifiedTiers.join(", ")}.` : " Aprovado no catálogo de Tiers (pronto para uso no Roteador Local).";
        setStatusMessage({
          type: "success",
          text: `${mid} qualificado com ${res.evalScore} pts (${res.latencyMs ?? "-"}ms).${tiersTxt}`
        });
      } else {
        const errReason = res.error || (!res.online ? "offline" : !res.toolCallOk ? "falhou em tool-calling/schema" : `score ${res.evalScore} < 70`);
        setModelQualifications((prev) => ({
          ...prev,
          [mid]: {
            status: "rejected",
            score: res.evalScore,
            latencyMs: res.latencyMs,
            qualifiedTiers: [],
            error: errReason
          }
        }));
        if (!res.online) {
          setModelTests((prev) => ({
            ...prev,
            [mid]: { status: "error", errorMsg: errReason, latency: res.latencyMs ?? void 0 }
          }));
        }
        setStatusMessage({
          type: "error",
          text: `${mid} não qualificado para Tier: ${errReason}.`
        });
      }
    };
    const handleBatchQualifyVisible = async (targetIds) => {
      const ids = Array.isArray(targetIds) ? targetIds.filter((id) => id && !disabledModels.includes(id)) : paginatedModels.filter((m) => !disabledModels.includes(m.id)).map((m) => m.id);
      if (ids.length === 0) return;
      setStatusMessage({
        type: "info",
        text: `Rodando teste de qualificação de Tier (Tool-Calling + Schema) em ${ids.length} modelo(s) visíveis...`
      });
      for (const mid of ids) {
        await handleQualifySingleModel(mid);
      }
      setStatusMessage({
        type: "success",
        text: `Qualificação concluída para os ${ids.length} modelos visíveis. Escadas de Tier atualizadas.`
      });
    };
    const handleBatchTestVisible = async (targetIds) => {
      const ids = Array.isArray(targetIds) ? targetIds.filter((id) => id && !disabledModels.includes(id)) : paginatedModels.filter((m) => !disabledModels.includes(m.id)).map((m) => m.id);
      if (ids.length === 0) return;
      setStatusMessage({
        type: "info",
        text: `Executando healthcheck em lote para ${ids.length} modelos visíveis...`
      });
      for (const mid of ids) {
        await handleTestSingleModel(mid);
      }
      setStatusMessage({
        type: "success",
        text: `Healthcheck concluído para os modelos visíveis.`
      });
    };
    const handleBatchDisableUnavailable = () => {
      const failed = Object.entries(modelTests).filter(([_, t]) => t.status === "error").map(([mid]) => mid);
      if (failed.length === 0) {
        setStatusMessage({
          type: "info",
          text: "Nenhum modelo com erro identificado nos testes recentes."
        });
        return;
      }
      const next = Array.from(/* @__PURE__ */ new Set([...disabledModels, ...failed]));
      setDisabledModels(next);
      localStorage.setItem("nexusmind_disabled_models", JSON.stringify(next));
      setStatusMessage({
        type: "success",
        text: `${failed.length} modelo(s) indisponível(is) foram desativados do catálogo local.`
      });
    };
    const handleToggleModel = (mid) => {
      let next;
      if (disabledModels.includes(mid)) {
        next = disabledModels.filter((id) => id !== mid);
      } else {
        next = [...disabledModels, mid];
      }
      setDisabledModels(next);
      localStorage.setItem("nexusmind_disabled_models", JSON.stringify(next));
    };
    const handleEnableFilteredBulk = (targetIds) => {
      const idsToEnable = new Set(
        Array.isArray(targetIds) ? targetIds.filter(Boolean) : filteredModels.map((m) => m.id)
      );
      if (idsToEnable.size === 0) return;
      const next = disabledModels.filter((id) => !idsToEnable.has(id));
      setDisabledModels(next);
      localStorage.setItem("nexusmind_disabled_models", JSON.stringify(next));
      setStatusMessage({ type: "success", text: `${idsToEnable.size} modelo(s) filtrado(s) ativados em massa.` });
    };
    const handleDisableFilteredBulk = (targetIds) => {
      const idsToDisable = (Array.isArray(targetIds) ? targetIds : filteredModels.map((m) => m.id)).filter(Boolean);
      if (idsToDisable.length === 0) return;
      const next = Array.from(/* @__PURE__ */ new Set([...disabledModels, ...idsToDisable]));
      setDisabledModels(next);
      localStorage.setItem("nexusmind_disabled_models", JSON.stringify(next));
      setStatusMessage({ type: "info", text: `${idsToDisable.length} modelo(s) filtrado(s) desativados em massa.` });
    };
    const handleDisableFreeBulk = () => {
      const freeIds = models.map((m) => m.id).filter((id) => {
        const low = String(id || "").toLowerCase();
        return low.includes(":free") || low.includes("-free") || low.endsWith("free");
      });
      if (freeIds.length === 0) return;
      const next = Array.from(/* @__PURE__ */ new Set([...disabledModels, ...freeIds]));
      setDisabledModels(next);
      localStorage.setItem("nexusmind_disabled_models", JSON.stringify(next));
      setStatusMessage({ type: "info", text: `${freeIds.length} modelo(s) :free desativados em massa.` });
    };
    const handleSyncModelsToBuzz = async () => {
      var _a2, _b2, _c2, _d;
      setLoadingSync(true);
      setStatusMessage({
        type: "info",
        text: "Sincronizando catálogo dinâmico e modelos validados com Goose e Pi..."
      });
      try {
        const catalogSync = await catalogService.sync({ force: true, reason: "manual" });
        if (catalogSync.snapshot && catalogSync.status !== "error") {
          setCatalogSnapshot(catalogSync.snapshot);
          if (catalogSync.banner) {
            setStatusMessage({ type: "success", text: catalogSync.banner });
          } else if (catalogSync.unchanged) {
            setStatusMessage({
              type: "info",
              text: "Catálogo já está sincronizado (sem mudanças no hash)."
            });
          } else {
            setStatusMessage({
              type: "success",
              text: "Catálogo sincronizado com Goose e Pi."
            });
          }
          setLoadingSync(false);
          return;
        }
        const localKeys = await readAllLocalGroupKeys(ctx).catch(() => ({}));
        const syncProviders = Object.values(buildDynamicSyncProviders(activeGroups));
        const effectiveKeys = {};
        for (const grp of activeGroups) {
          effectiveKeys[grp.id] = grp.defaultKey || localKeys[grp.id] || await resolveGroupKey(ctx, grp.id);
        }
        if (effectiveKeys.nexusmind_openai && !syncProviders.some((p) => p.id === "nexusmind_responses")) {
          syncProviders.push({
            id: "nexusmind_responses",
            groupName: "NexusMind Responses",
            engine: "openai",
            api_key_env: "OPENAI_API_KEY",
            base_url: `${GATEWAY_ANTHROPIC_BASE_URL}/responses`,
            display_name: "NexusMind Responses",
            description: "OpenAI Responses API e WebSocket streaming via NexusMind",
            default_ctx: 131072,
            default_out: 8192,
            default_model: "gpt-5",
            pi_api: "openai-compatible",
            pi_baseUrl: `${GATEWAY_ANTHROPIC_BASE_URL}/responses`,
            platform: "openai",
            rate_multiplier: 1,
            enabled: true
          });
          effectiveKeys.nexusmind_responses = effectiveKeys.nexusmind_openai;
        }
        const controlPlaneApproved = /* @__PURE__ */ new Set();
        const controlPlaneBlocked = /* @__PURE__ */ new Set();
        if (typeof ((_a2 = ctx == null ? void 0 : ctx.host) == null ? void 0 : _a2.readFile) === "function") {
          for (const cpPath of [
            "~/.buzz/.scratch/model-control-plane.json",
            "/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"
          ]) {
            try {
              const raw = await ctx.host.readFile(cpPath);
              if (!raw) continue;
              const txt = typeof raw === "string" ? raw : new TextDecoder().decode(raw);
              const cp = JSON.parse(txt);
              if (Array.isArray(cp == null ? void 0 : cp.models)) {
                for (const m of cp.models) {
                  const mid = String((m == null ? void 0 : m.model) || "").trim().toLowerCase();
                  if (!mid) continue;
                  if (m.policyState === "blocked" || m.online === false) {
                    controlPlaneBlocked.add(mid);
                  } else if (m.evalApproved && m.online) {
                    controlPlaneApproved.add(mid);
                  }
                }
                break;
              }
            } catch {
            }
          }
        }
        const validatedLowerSet = new Set(controlPlaneApproved);
        const failedLowerSet = new Set(controlPlaneBlocked);
        for (const [mid, q] of Object.entries(qualityBench || {})) {
          const low = String(mid || "").trim().toLowerCase();
          if (!low) continue;
          if ((q == null ? void 0 : q.online) && (q == null ? void 0 : q.toolCallOk)) validatedLowerSet.add(low);
          else if (q && (!q.online || q.toolCallOk === false)) failedLowerSet.add(low);
        }
        for (const [mid, t] of Object.entries(modelTests || {})) {
          const low = String(mid || "").trim().toLowerCase();
          if (!low) continue;
          if ((t == null ? void 0 : t.status) === "ok") validatedLowerSet.add(low);
          else if ((t == null ? void 0 : t.status) === "error") failedLowerSet.add(low);
        }
        const groupModelsMap = {};
        for (const sp of syncProviders) {
          groupModelsMap[sp.id] = [];
        }
        const candidateIds = /* @__PURE__ */ new Set();
        for (const item of models) if (item == null ? void 0 : item.id) candidateIds.add(String(item.id));
        for (const mid of Object.keys(qualityBench || {})) candidateIds.add(mid);
        for (const mid of Object.keys(modelTests || {})) candidateIds.add(mid);
        for (const mid of controlPlaneApproved) {
          const exact = ((_b2 = models.find((m) => String((m == null ? void 0 : m.id) || "").toLowerCase() === mid)) == null ? void 0 : _b2.id) || mid;
          candidateIds.add(exact);
        }
        for (const mid of candidateIds) {
          if (!mid || disabledModels.includes(mid) || isUnsupportedAgentModel(mid)) continue;
          const low = mid.toLowerCase();
          if (failedLowerSet.has(low)) continue;
          const itemObj = models.find((m) => (m == null ? void 0 : m.id) === mid) || { id: mid };
          const grps = getModelGroups(itemObj, activeGroupsMap);
          const primaryGrp = grps[0];
          if (getModelAccessMode(mid, primaryGrp, vipPolicy, disabledModels) === "blocked") continue;
          const hasExplicitNewGroup = grps.some((g) => {
            var _a3;
            return ((_a3 = activeGroupsMap[g]) == null ? void 0 : _a3.platformKey) === "gemini";
          });
          if (validatedLowerSet.size > 0 && !validatedLowerSet.has(low) && !hasExplicitNewGroup) continue;
          for (const g of grps) {
            if (groupModelsMap[g] && !groupModelsMap[g].includes(mid)) {
              groupModelsMap[g].push(mid);
            }
          }
        }
        for (const sp of syncProviders) {
          if (!groupModelsMap[sp.id] || groupModelsMap[sp.id].length === 0) {
            groupModelsMap[sp.id] = [sp.default_model];
          }
        }
        let usageData = { byModel: {}, sampleSize: 0 };
        try {
          usageData = await loadGatewayUsageByModel(ctx);
        } catch {
        }
        const gooseModelsMap = selectTopGooseModelsByGroup({
          groupModelsMap,
          groups: activeGroupsMap,
          catalogModels: models,
          usageByModel: usageData.byModel,
          usageSampleSize: usageData.sampleSize,
          liveProbes: modelTests,
          limit: GOOSE_MAX_MODELS_PER_GROUP
        });
        const syncPayload = {
          effectiveKeys,
          providers: syncProviders,
          groupModels: groupModelsMap,
          gooseModels: gooseModelsMap
        };
        const pythonSyncScript = `
import os, sys, json
payload = json.loads(${JSON.stringify(JSON.stringify(syncPayload))})
scripts_dir = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts")
if os.path.isdir(scripts_dir) and scripts_dir not in sys.path:
    sys.path.insert(0, scripts_dir)
import sync_providers
res = sync_providers.sync_from_payload(payload, update_keychain=True)
print("SYNC_SUCCESS", json.dumps(res))
`;
        if (ctx.host && ctx.host.spawn) {
          const proc = await ctx.host.spawn("python", {
            args: [pythonSyncScript]
          });
          await proc.exited;
          await registerRouterProviderViaPlugin(ctx).catch(() => {
          });
        }
        const now = (/* @__PURE__ */ new Date()).toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit"
        });
        setLastSyncTime(now);
        localStorage.setItem("nexusmind_last_sync_time", now);
        const totalActive = models.filter((m) => !disabledModels.includes(m.id)).length;
        const gooseTotal = Object.values(gooseModelsMap).reduce((acc, arr) => acc + arr.length, 0);
        setStatusMessage({
          type: "success",
          text: `Sincronização concluída (${syncProviders.length} provedores)! Goose: ${gooseTotal} modelos (top ${GOOSE_MAX_MODELS_PER_GROUP} por provedor). Pi: ${totalActive} ativos (${disabledModels.length} desativados expurgados).`
        });
        try {
          (_d = (_c2 = ctx == null ? void 0 : ctx.notifications) == null ? void 0 : _c2.notify) == null ? void 0 : _d.call(_c2, {
            title: "NexusMind Gateway",
            body: `Sincronizado (${syncProviders.length} provedores): ${gooseTotal} modelos no Goose e ${totalActive} ativos no Pi.`
          });
        } catch {
        }
      } catch (err) {
        setStatusMessage({
          type: "error",
          text: `Erro ao sincronizar com Buzz: ${err.message}`
        });
      } finally {
        setLoadingSync(false);
      }
    };
    React.useMemo(() => {
      const counts = { all: models.length };
      for (const g of activeGroups) {
        counts[g.id] = 0;
      }
      for (const m of models) {
        const grps = getModelGroups(m, activeGroupsMap);
        for (const g of grps) {
          counts[g] = (counts[g] ?? 0) + 1;
        }
      }
      return counts;
    }, [models, activeGroups, activeGroupsMap]);
    React.useMemo(() => {
      const scoped = models.filter((m) => {
        if (selectedGroupTab !== "all") {
          const grps = getModelGroups(m);
          if (!grps.includes(selectedGroupTab)) return false;
        }
        return true;
      });
      let active = 0;
      let disabled = 0;
      let online = 0;
      let error = 0;
      for (const m of scoped) {
        const mid = m.id || "";
        if (disabledModels.includes(mid)) disabled++;
        else active++;
        const t = modelTests[mid];
        if ((t == null ? void 0 : t.status) === "ok") online++;
        else if ((t == null ? void 0 : t.status) === "error") error++;
      }
      return { all: scoped.length, active, disabled, online, error };
    }, [models, selectedGroupTab, disabledModels, modelTests]);
    const filteredModels = React.useMemo(() => {
      return models.filter((m) => {
        var _a2;
        const mid = m.id || "";
        const lower = mid.toLowerCase();
        if (selectedGroupTab !== "all") {
          const grps = getModelGroups(m);
          if (!grps.includes(selectedGroupTab)) return false;
        }
        const isDisabled = disabledModels.includes(mid);
        const testStatus = (_a2 = modelTests[mid]) == null ? void 0 : _a2.status;
        if (statusFilter === "active" && isDisabled) return false;
        if (statusFilter === "disabled" && !isDisabled) return false;
        if (statusFilter === "online" && testStatus !== "ok") return false;
        if (statusFilter === "error" && testStatus !== "error") return false;
        if (filterFree && !lower.includes(":free") && !lower.includes("free")) return false;
        if (filterReasoning && !lower.includes("reasoning") && !lower.includes("think") && !lower.includes("r1") && !lower.includes("luna")) {
          return false;
        }
        if (searchQuery.trim() && !lower.includes(searchQuery.trim().toLowerCase())) {
          return false;
        }
        return true;
      });
    }, [models, selectedGroupTab, statusFilter, disabledModels, modelTests, filterFree, filterReasoning, searchQuery]);
    const totalPages = pageSize === 0 ? 1 : Math.max(1, Math.ceil(filteredModels.length / (pageSize || 15)));
    React.useEffect(() => {
      if (currentPage > totalPages) {
        setCurrentPage(totalPages);
      }
    }, [totalPages, currentPage]);
    const paginatedModels = pageSize === 0 ? filteredModels : filteredModels.slice((currentPage - 1) * pageSize, currentPage * pageSize);
    if (isSettingsCard) {
      const openFullPage = () => {
        var _a2, _b2;
        try {
          if ((_a2 = ctx.navigation) == null ? void 0 : _a2.open) {
            ctx.navigation.open({
              version: 1,
              kind: "page",
              pluginId: "digital.nexusmind.buzz",
              pageId: "nexusmind"
            });
            return;
          }
          if ((_b2 = ctx.navigation) == null ? void 0 : _b2.navigate) {
            ctx.navigation.navigate("nexusmind");
            return;
          }
        } catch {
        }
        window.location.hash = "#/nexusmind";
      };
      return h(
        "div",
        {
          "data-nexusmind-root": "true",
          className: "nm-card-pad",
          style: { display: "flex", flexDirection: "column", gap: "12px" }
        },
        h("style", { "data-nexusmind-theme": "true" }, NEXUSMIND_THEME_CSS),
        h(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
              flexWrap: "wrap"
            }
          },
          h(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "10px" } },
            h("div", { className: "nm-brand-icon", style: { width: "32px", height: "32px" } }, SVG_ICONS.dashboard({ h, width: 16, height: 16 })),
            h(
              "div",
              null,
              h(
                "div",
                { style: { display: "flex", alignItems: "center", gap: "6px" } },
                h("span", { style: { fontWeight: "600", fontSize: "13px", color: "var(--nm-fg)" } }, "NexusMind Gateway"),
                h("span", { className: "nm-pill", "data-tone": "accent", style: { fontSize: "10px" } }, "v2.8")
              ),
              h(
                "div",
                { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
                `${resolveAccountDisplayLabel(profileData, savedAccount)} · ${profileData && typeof profileData.balance === "number" ? `$${profileData.balance.toFixed(2)}${profileState.status === "stale" ? ` (${formatResourceStatusLabel(profileState)})` : ""}` : formatResourceStatusLabel(profileState)} · ${models.length} modelos`
              )
            )
          ),
          h(
            "button",
            { type: "button", className: "nm-btn", onClick: openFullPage },
            "Abrir Cockpit ↗"
          )
        ),
        h(
          "div",
          { style: { display: "flex", gap: "8px", flexWrap: "wrap" } },
          h(
            "button",
            { type: "button", className: "nm-btn", onClick: handlePullModelsFromNexusMind, disabled: loadingPull },
            loadingPull ? "Puxando..." : "Puxar Modelos"
          ),
          h(
            "button",
            { type: "button", className: "nm-btn", "data-variant": "primary", onClick: handleSyncModelsToBuzz, disabled: loadingSync },
            loadingSync ? "Sincronizando..." : "Sincronizar no Buzz"
          )
        )
      );
    }
    const renderDisconnectedHero = () => {
      return h(
        "div",
        {
          style: {
            maxWidth: "520px",
            margin: "48px auto",
            backgroundColor: "var(--bg-panel, #1a1a1a)",
            border: "1px solid var(--border-primary, #2e2e2e)",
            borderRadius: "12px",
            padding: "28px 32px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center"
          }
        },
        h(
          "div",
          {
            style: {
              width: "44px",
              height: "44px",
              borderRadius: "10px",
              backgroundColor: "var(--affordance-subtle, #282828)",
              border: "1px solid var(--border-primary, #333333)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--text-primary, #ffffff)",
              marginBottom: "14px"
            }
          },
          SVG_ICONS.plug({ h, width: 22, height: 22 })
        ),
        h(
          "h1",
          { style: { fontSize: "18px", fontWeight: "600", margin: "0 0 6px", color: "var(--text-primary, #ffffff)" } },
          "NexusMind Gateway"
        ),
        h(
          "p",
          {
            style: {
              fontSize: "13px",
              color: "var(--text-tertiary, #a4a4a4)",
              lineHeight: "1.5",
              margin: "0 0 22px"
            }
          },
          "Conecte sua conta NexusMind para sincronizar modelos OpenAI, Anthropic Claude, Google Gemini e xAI Grok com os agentes do Buzz Desktop."
        ),
        h(
          "button",
          {
            type: "button",
            className: "nm-btn",
            "data-variant": "primary",
            onClick: handleStartOAuthFlow,
            disabled: authInFlight,
            style: { width: "100%", padding: "10px 18px", fontSize: "13px", marginBottom: "10px" }
          },
          SVG_ICONS.plug({ h, width: 15, height: 15 }),
          authInFlight ? "Aguardando no Navegador..." : "Conectar via OAuth / MCP"
        ),
        h(
          "div",
          { style: { display: "flex", gap: "8px", width: "100%", marginBottom: "20px" } },
          h(
            "button",
            {
              onClick: handleOpenInBrowser,
              style: {
                flex: "1",
                borderRadius: "6px",
                padding: "8px 12px",
                backgroundColor: "var(--affordance-subtle, #232323)",
                color: "var(--text-primary, #ffffff)",
                border: "1px solid var(--border-primary, #333333)",
                cursor: "pointer",
                fontSize: "12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px"
              }
            },
            SVG_ICONS.external({ h, width: 13, height: 13 }),
            "Abrir no Navegador"
          ),
          h(
            "button",
            {
              onClick: handleCopyAuthUrl,
              style: {
                flex: "1",
                borderRadius: "6px",
                padding: "8px 12px",
                backgroundColor: "var(--affordance-subtle, #232323)",
                color: "var(--text-primary, #ffffff)",
                border: "1px solid var(--border-primary, #333333)",
                cursor: "pointer",
                fontSize: "12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px"
              }
            },
            SVG_ICONS.copy({ h, width: 13, height: 13 }),
            "Copiar Link"
          )
        ),
        h(
          "div",
          {
            style: {
              width: "100%",
              height: "1px",
              backgroundColor: "var(--border-primary, #2e2e2e)",
              marginBottom: "16px"
            }
          }
        ),
        h(
          "div",
          { style: { width: "100%", textAlign: "left" } },
          h(
            "label",
            { style: { fontSize: "11px", color: "var(--text-tertiary, #a4a4a4)", display: "block", marginBottom: "6px" } },
            "Ou conecte manualmente com API Key (sk-...) ou Token:"
          ),
          h(
            "div",
            { style: { display: "flex", gap: "8px" } },
            h("input", {
              type: "password",
              placeholder: "sk-... ou mcp_at_...",
              value: manualKeyInput,
              onChange: (e) => setManualKeyInput(e.target.value),
              style: {
                flex: "1",
                backgroundColor: "var(--surface-inset, #101010)",
                border: "1px solid var(--border-primary, #333333)",
                borderRadius: "6px",
                padding: "8px 12px",
                color: "var(--text-primary, #ffffff)",
                fontSize: "12px",
                outline: "none"
              }
            }),
            h(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "primary",
                onClick: handleManualKeyConnect,
                style: { padding: "8px 14px" }
              },
              "Conectar"
            )
          )
        )
      );
    };
    return h(
      "div",
      {
        "data-nexusmind-root": "true",
        className: "nm-workspace"
      },
      h("style", { "data-nexusmind-theme": "true" }, NEXUSMIND_THEME_CSS),
      !isConnected ? h("div", { className: "nm-container" }, renderDisconnectedHero()) : h(
        "div",
        { className: "nm-container" },
        // 1. CASCA V3 DO NEXUSMIND (T160: marca + saúde + ações + 6 abas em uma linha)
        (() => {
          const activeModelsCount = models.filter((m) => !disabledModels.includes(m.id)).length;
          const shellTabs = buildV3ShellTabs({
            activeModelsCount,
            agentsCount: buzzAgentsCount,
            devShowcaseEnabled
          });
          const gatewayHealth = deriveGatewayHealth({
            routerHealth,
            profileStatus: profileState.status,
            dashboardStatus: dashboardState.status,
            modelsCount: models.length
          });
          const handleOpenRecharge = async () => {
            try {
              if (ctx.host && ctx.host.spawn) {
                await ctx.host.spawn("open", { args: [NEXUSMIND_RECHARGE_URL] });
                return;
              }
            } catch {
            }
            try {
              if (typeof window !== "undefined" && window.open) {
                window.open(NEXUSMIND_RECHARGE_URL, "_blank");
              }
            } catch {
            }
          };
          const accountName = resolveAccountDisplayLabel(profileData, savedAccount);
          const shellActions = h(
            "div",
            { className: "nm-shell-actions" },
            h(
              "span",
              { className: "nm-account", title: accountName },
              accountName,
              h(
                "button",
                {
                  type: "button",
                  className: "nm-btn",
                  "data-variant": "ghost",
                  onClick: handleDisconnect,
                  title: "Desconectar conta",
                  "aria-label": "Desconectar conta",
                  style: { padding: "0 4px", fontSize: "11px" }
                },
                "✕"
              )
            ),
            h(
              "button",
              {
                type: "button",
                className: "nm-btn",
                onClick: handleOpenRecharge,
                title: `Abrir recarga (${NEXUSMIND_RECHARGE_URL})`
              },
              "Recarregar saldo"
            ),
            h(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "primary",
                onClick: handleSyncModelsToBuzz,
                disabled: loadingSync
              },
              SVG_ICONS.sync({ h, width: 13, height: 13 }),
              loadingSync ? "Sincronizando..." : "Sincronizar modelos"
            )
          );
          const missingSecretGroups = ((catalogSnapshot == null ? void 0 : catalogSnapshot.groups) || []).filter((g) => g.needs_key_paste);
          const statusBanner = statusMessage || missingSecretGroups.length > 0 ? h(
            "div",
            { style: { display: "flex", flexDirection: "column", gap: "8px" } },
            statusMessage ? h(
              "div",
              {
                className: "nm-status-banner",
                role: "status",
                "data-tone": statusMessage.type === "success" ? "ok" : statusMessage.type === "error" ? "danger" : "info"
              },
              h("span", null, statusMessage.text),
              h(
                "button",
                {
                  type: "button",
                  className: "nm-status-banner-close",
                  onClick: () => setStatusMessage(null),
                  "aria-label": "Fechar mensagem"
                },
                "✕"
              )
            ) : null,
            ...missingSecretGroups.map(
              (grp) => h(
                "div",
                {
                  key: `missing-secret-${grp.id}`,
                  className: "nm-status-banner",
                  role: "status",
                  "data-tone": "warn"
                },
                h(
                  "span",
                  null,
                  `${grp.name}: ${grp.warning || MISSING_LOCAL_SECRET_WARNING}`
                ),
                h(
                  "div",
                  { style: { display: "flex", alignItems: "center", gap: "6px" } },
                  h("input", {
                    type: "password",
                    placeholder: "Colar chave sk-... (uma vez)",
                    value: missingKeyDrafts[grp.provider_id] || "",
                    onChange: (e) => setMissingKeyDrafts((prev) => {
                      var _a2;
                      return {
                        ...prev,
                        [grp.provider_id]: ((_a2 = e == null ? void 0 : e.target) == null ? void 0 : _a2.value) ?? ""
                      };
                    }),
                    style: { width: "200px", padding: "4px 8px", fontSize: "12px" }
                  }),
                  h(
                    "button",
                    {
                      type: "button",
                      disabled: savingLocalSecretGroup === grp.provider_id,
                      onClick: () => void handleSaveGroupLocalSecret(grp.provider_id),
                      style: { padding: "4px 10px", fontSize: "12px" }
                    },
                    savingLocalSecretGroup === grp.provider_id ? "Salvando..." : "Salvar chave"
                  )
                )
              )
            )
          ) : null;
          const sectionBody = activeSection === "overview" ? h(OverviewTab, {
            token: mcpToken !== "connected" ? mcpToken : "",
            loadToken: () => loadPersistedAccountToken(ctx),
            catalogSnapshot
          }) : activeSection === "showcase" && devShowcaseEnabled ? h(DevShowcaseTab, { hostUI }) : activeSection === "routing" ? h(RoutingTab, {
            hostUI,
            quarantinesCount: Object.keys(quarantines).length,
            rankingElement: h(ModelRankingTab, {
              models,
              disabledModels,
              modelTests,
              onTestSingleModel: handleTestSingleModel,
              onNotify: setStatusMessage,
              vipPolicy,
              onSetModelAccessMode: handleSetModelAccessMode,
              onQuickProtectVips: handleQuickProtectVips,
              qualityBench,
              onUpdateQualityBench: setQualityBench,
              quarantines
            }),
            routerElement: h(LocalRouterTab, {
              models,
              onNotify: setStatusMessage
            }),
            autopilotElement: h(AutopilotFailoverTab, {
              models,
              disabledModels,
              vipPolicy,
              onUpdateVipPolicy: handleUpdateVipPolicy,
              autopilotCfg,
              onUpdateAutopilotCfg: (next) => {
                setAutopilotCfg(next);
                saveAutopilotConfig(next);
              },
              quarantines,
              onRefreshQuarantines: () => setQuarantines(loadQuarantines()),
              qualityBench,
              onUpdateQualityBench: setQualityBench,
              failoverLog,
              onRefreshFailoverLog: () => setFailoverLog(loadFailoverLog()),
              rankingSnapshot: liveRankingSnapshot,
              onNotify: setStatusMessage
            })
          }) : activeSection === "usage" ? h(UsageTab, {
            token: mcpToken !== "connected" ? mcpToken : "",
            loadToken: () => loadPersistedAccountToken(ctx),
            hostUI,
            onNotify: (text) => setStatusMessage({ type: "info", text })
          }) : activeSection === "quality" ? h(QualityTab, {
            token: mcpToken !== "connected" ? mcpToken : "",
            loadToken: () => loadPersistedAccountToken(ctx),
            qualityBench,
            onNotify: setStatusMessage,
            onMeasureNow: async (onProgress) => {
              const candidates = ((liveRankingSnapshot == null ? void 0 : liveRankingSnapshot.models) || []).filter((r) => !r.isDisabled).slice(0, 8).map((r) => ({
                model: r.model,
                group: activeGroupsMap[r.group] || activeGroups[0]
              }));
              if (candidates.length === 0) return;
              onProgress(`Medindo 0/${candidates.length}...`);
              const updated = await runBatchQualityBench(
                ctx,
                candidates,
                (done, total) => onProgress(`Medindo ${done}/${total}...`)
              );
              setQualityBench(updated);
              setStatusMessage({
                type: "success",
                text: `Medição concluída para ${candidates.length} modelos.`
              });
            }
          }) : activeSection === "agents" ? h(NexusMindAgentsTab, {
            models,
            disabledModels,
            modelTests,
            onNotify: setStatusMessage,
            vipPolicy,
            onToggleVipAgent: handleToggleVipAgent,
            onFailoverAgent: (agentKey) => handleFailoverAgent(agentKey, "Failover manual pela aba Agentes", "manual"),
            agentUsageBySlug,
            hostUI,
            renderModelMark: (modelId, groupId) => renderBrandIcon(React, {
              model: modelId,
              groupId,
              size: 16,
              hostUI
            })
          }) : h(ModelsTab, {
            models,
            disabledModels,
            activeGroups,
            activeGroupsMap,
            isOfflineGroups,
            getModelGroups,
            modelTests,
            modelQualifications,
            qualityBench,
            quarantines,
            vipPolicy,
            usageByModelCache,
            loadingCatalog: loadingPull,
            token: mcpToken !== "connected" ? mcpToken : "",
            loadToken: () => loadPersistedAccountToken(ctx),
            hostUI,
            onToggleModel: handleToggleModel,
            onTestSingleModel: handleTestSingleModel,
            onQualifySingleModel: handleQualifySingleModel,
            onSetModelAccessMode: handleSetModelAccessMode,
            onEnableFilteredBulk: handleEnableFilteredBulk,
            onDisableFilteredBulk: handleDisableFilteredBulk,
            onDisableFreeBulk: handleDisableFreeBulk,
            onBatchTestVisible: handleBatchTestVisible,
            onBatchQualifyVisible: handleBatchQualifyVisible,
            onQuickProtectVips: handleQuickProtectVips,
            onBatchDisableUnavailable: handleBatchDisableUnavailable,
            onPullModels: handlePullModelsFromNexusMind
          });
          return renderAppShell(React, {
            title: "NexusMind",
            icon: "N",
            statusBadge: renderGatewayHealthPill(React, gatewayHealth),
            tabs: shellTabs,
            activeTab: activeSection,
            onTabChange: (tab) => setActiveSection(tab),
            tabVariant: "navigation",
            tabsStyle: "v3",
            navLabel: "Navegação do NexusMind",
            actions: shellActions,
            banner: statusBanner,
            hostUI,
            children: sectionBody
          });
        })()
      )
    );
  }
  ctx.pages.register({
    id: "nexusmind",
    title: "NexusMind Gateway",
    layout: "workspace",
    primary: true,
    placement: "topbar",
    icon: ICON,
    component: function NexusMindMainPage() {
      return h(NexusMindComponent, { isSettingsCard: false });
    }
  });
  if (ctx.settingsCards) {
    ctx.settingsCards.register({
      id: "nexusmind-settings",
      title: "NexusMind Gateway",
      group: "AI Models & Gateways",
      component: function NexusMindSettings() {
        return h(NexusMindComponent, { isSettingsCard: true });
      }
    });
  }
  const bgHandledErrorSigs = /* @__PURE__ */ new Set();
  const bgInFlightAgents = /* @__PURE__ */ new Set();
  const runBackgroundFailover = async (agentKeyOrName, errorText, trigger, httpStatus) => {
    const dedup = String(agentKeyOrName || "").trim().toLowerCase();
    if (!dedup || bgInFlightAgents.has(dedup)) return;
    bgInFlightAgents.add(dedup);
    try {
      const cfg = loadAutopilotConfig();
      const vipPol = loadVipPolicy();
      const qBench = loadSavedQualityBench();
      let cachedModels = [];
      let disabledList = [];
      try {
        const rawM = localStorage.getItem("nexusmind_cached_models");
        if (rawM) cachedModels = JSON.parse(rawM);
        const rawD = localStorage.getItem("nexusmind_disabled_models");
        if (rawD) disabledList = JSON.parse(rawD);
      } catch {
      }
      const usage = await loadGatewayUsageByModel(ctx).catch(() => ({ byModel: {}, sampleSize: 0 }));
      const dynamicGroupsMap = getActiveGroupsMap();
      const rankSnap = buildModelRankingSnapshot({
        catalogModels: cachedModels,
        groups: dynamicGroupsMap,
        usageByModel: usage.byModel,
        usageSampleSize: usage.sampleSize,
        disabledModels: disabledList,
        tier: "geral",
        policy: loadSavedRoutingPolicy(),
        vipPolicy: vipPol,
        qualityBench: qBench,
        quarantines: loadQuarantines()
      });
      await executeAgentFailover(ctx, dynamicGroupsMap, {
        agentKeyOrName,
        errorText,
        httpStatus,
        trigger,
        rankingSnapshot: rankSnap,
        vipPolicy: vipPol,
        qualityBench: qBench,
        disabledModels: disabledList,
        wakeAfter: cfg.wakeOnFailover,
        notify: cfg.notifyOnFailover
      });
    } catch (err) {
      console.warn("[NEXUSMIND] Falha no failover em background:", err);
    } finally {
      bgInFlightAgents.delete(dedup);
    }
  };
  const onBgOrgfyFailover = (e) => {
    const detail = (e == null ? void 0 : e.detail) || e || {};
    const target = detail.agentKey || detail.agente || detail.agentName || detail.agent_pubkey;
    if (!target) return;
    const rawStatus = Number(detail.httpStatus ?? detail.status ?? detail.statusCode);
    const httpStatus = Number.isFinite(rawStatus) && rawStatus >= 100 && rawStatus <= 599 ? rawStatus : void 0;
    void runBackgroundFailover(
      String(target),
      String(detail.error || detail.reason || "orgfy.failover.requested"),
      "orgfy_event",
      httpStatus
    );
  };
  try {
    if (typeof window !== "undefined" && window.addEventListener) {
      window.addEventListener("orgfy.failover.requested", onBgOrgfyFailover);
    }
    const bus = (ctx == null ? void 0 : ctx.events) || (ctx == null ? void 0 : ctx.bus);
    if (typeof (bus == null ? void 0 : bus.on) === "function") {
      bus.on("orgfy.failover.requested", onBgOrgfyFailover);
    }
  } catch {
  }
  let bgAutopilotTimer = null;
  const startBgAutopilotTimer = () => {
    if (bgAutopilotTimer) clearInterval(bgAutopilotTimer);
    const cfg = loadAutopilotConfig();
    const intervalMs = Math.max(5, cfg.pollIntervalSec || 12) * 1e3;
    bgAutopilotTimer = setInterval(() => {
      const liveCfg = loadAutopilotConfig();
      if (!liveCfg.enabled) return;
      const detected = scanLiveAgentErrors(ctx);
      for (const err of detected) {
        if (bgHandledErrorSigs.has(err.signature)) continue;
        bgHandledErrorSigs.add(err.signature);
        void runBackgroundFailover(err.agentKey, err.errorText, "watchdog");
      }
    }, intervalMs);
    if (typeof (bgAutopilotTimer == null ? void 0 : bgAutopilotTimer.unref) === "function") {
      bgAutopilotTimer.unref();
    }
  };
  startBgAutopilotTimer();
  if (typeof (ctx == null ? void 0 : ctx.on) === "function") {
    ctx.on("dispose", () => {
      if (bgAutopilotTimer) {
        clearInterval(bgAutopilotTimer);
        bgAutopilotTimer = null;
      }
      try {
        if (typeof window !== "undefined" && window.removeEventListener) {
          window.removeEventListener("orgfy.failover.requested", onBgOrgfyFailover);
        }
        const bus = (ctx == null ? void 0 : ctx.events) || (ctx == null ? void 0 : ctx.bus);
        if (typeof (bus == null ? void 0 : bus.off) === "function") {
          bus.off("orgfy.failover.requested", onBgOrgfyFailover);
        }
      } catch {
      }
    });
  }
  const hostGetJson = async (url, bearerToken, timeoutMs = 1e4) => {
    var _a2;
    if (!((_a2 = ctx == null ? void 0 : ctx.host) == null ? void 0 : _a2.request)) {
      throw new Error("ctx.host.request indisponível neste runtime do Buzz");
    }
    const t0 = performance.now();
    const res = await ctx.host.request({
      url,
      method: "GET",
      headers: {
        Authorization: `Bearer ${bearerToken}`,
        Accept: "application/json",
        "User-Agent": "BuzzDesktop/NexusMindPlugin"
      },
      timeoutMs
    });
    const latencyMs = Math.round(performance.now() - t0);
    let parsed = null;
    try {
      parsed = res.body ? JSON.parse(res.body) : null;
    } catch {
      parsed = null;
    }
    return { status: res.status, body: res.body, json: parsed, latencyMs };
  };
  const resolveLiveAccountToken = async (forceRefresh = false) => {
    try {
      localStorage.removeItem("nexusmind_mcp_token");
    } catch {
    }
    return getAccountSessionManager(ctx).getAccessToken({ force: forceRefresh });
  };
  const fetchLiveQuotaFromApi = async () => {
    const sessionMgr = getAccountSessionManager(ctx);
    let token = await resolveLiveAccountToken(false);
    if (!token) {
      return {
        status: "unavailable",
        source: "unavailable",
        balanceUsd: null,
        currency: "USD",
        accountHolder: null,
        reason: sessionMgr.getState().expired ? SESSION_EXPIRED_MESSAGE : "Nenhum token OAuth/MCP da conta encontrado em ~/.buzz/.nexusmind_auth_session.json"
      };
    }
    const queryQuota = async (tok) => {
      var _a2, _b2, _c2;
      const t0 = performance.now();
      const res = shouldUseMcp(tok) ? await createNexusMindMcpClient(ctx, {
        getToken: () => tok,
        sessionManager: sessionMgr,
        storage: null,
        userAgent: "BuzzDesktop/NexusMindPlugin"
      }).getProfile() : await createNexusMindApiClient(ctx, {
        getToken: () => tok,
        storage: null,
        userAgent: "BuzzDesktop/NexusMindPlugin"
      }).getUserProfile();
      const latencyMs = Math.round(performance.now() - t0);
      if (res.status === "live" && res.data) {
        const u = res.data;
        const rawBalance = typeof u.balance === "number" ? u.balance : null;
        return {
          status: rawBalance !== null ? "active" : "partial",
          source: res.source === "mcp" ? "live_mcp" : "live_api",
          httpStatus: 200,
          latencyMs,
          balanceUsd: rawBalance,
          currency: "USD",
          accountHolder: u.username || u.email || null,
          role: u.role || null
        };
      }
      return {
        status: ((_a2 = res.error) == null ? void 0 : _a2.http_status) === 401 ? "unauthorized" : "error",
        httpStatus: ((_b2 = res.error) == null ? void 0 : _b2.http_status) ?? null,
        error: ((_c2 = res.error) == null ? void 0 : _c2.message) || "Erro ao consultar perfil"
      };
    };
    let result = await queryQuota(token);
    if (!shouldUseMcp(token) && (!result || result.httpStatus === 401)) {
      const renewedToken = await resolveLiveAccountToken(true);
      if (renewedToken && renewedToken !== token) {
        token = renewedToken;
        result = await queryQuota(token);
      }
    }
    if (result && (result.status === "active" || result.status === "partial")) {
      return result;
    }
    return {
      status: "unavailable",
      source: "live_api_error",
      httpStatus: (result == null ? void 0 : result.httpStatus) ?? null,
      balanceUsd: null,
      currency: "USD",
      accountHolder: null,
      error: (result == null ? void 0 : result.error) || "Sessão expirada ou sem permissão de leitura de saldo"
    };
  };
  if ((_a = ctx.decisions) == null ? void 0 : _a.registerProvider) {
    try {
      const disposeDecisionProvider = ctx.decisions.registerProvider(
        createNexusMindDecisionProvider(ctx, getActiveGroupsMap())
      );
      if (ctx.on && typeof disposeDecisionProvider === "function") {
        ctx.on("dispose", () => {
          try {
            disposeDecisionProvider();
          } catch {
          }
        });
      }
      console.log("[NEXUSMIND] DecisionProvider 'nexusmind-fast' registrado em ctx.decisions.");
    } catch (err) {
      console.warn("[NEXUSMIND] Falha ao registrar DecisionProvider:", err);
    }
  }
  if ((_b = ctx.agents) == null ? void 0 : _b.addInstructions) {
    try {
      ctx.agents.addInstructions({
        id: "nexusmind-gateway-v2",
        text: `NexusMind AI Gateway (Cortexx Platform) — Roteamento Unificado & Melhor Modelo por Tier:
Acesso dinâmico a todos os grupos de modelos LLM ativos na conta NexusMind (OpenAI, Claude, Gemini-Saldo, Antigravity, Grok e novos grupos) com roteamento inteligente, ping real e DecisionProvider nativo.
Ferramentas nativas do Gateway:
1. nexusmind_models({ group? }): Consulta modelos disponíveis em tempo real (/v1/models) via host bridge com latência real.
2. nexusmind_status(): Ping HTTP real nos grupos ativos da conta e consulta ao vivo de saldo/perfil (/api/v1/user/profile).
3. nexusmind_best_model({ tier?, exclude_models?, prefer_free?, avoid_free?, max_probes? }): Faz ping real em paralelo e elege o melhor modelo saudável para o tier ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision'), evitando modelos :free com rate limit por padrão.
4. nexusmind_apply_best_model({ agente, tier?, exclude_models?, prefer_free? }): Seleciona o melhor modelo saudável para o tier e já aplica diretamente no agente via ctx.agents.save().
5. nexusmind_model_ranking({ tier?, live_probe?, avoid_free?, limit? }): Retorna o ranking real de modelos combinando telemetria do Gateway (nm_usage.json) + ping ao vivo, e atualiza ~/.buzz/.scratch/nexusmind-model-ranking.json para todo o ecossistema.
Use nexusmind_model_ranking, nexusmind_best_model ou nexusmind_apply_best_model sempre que precisar garantir o melhor modelo online para um card ou recuperar de erro 429/502.`
      });
      console.log("[NEXUSMIND] ctx.agents.addInstructions registrado com sucesso.");
    } catch (err) {
      console.warn("[NEXUSMIND] Falha ao registrar addInstructions:", err);
    }
  }
  if ((_c = ctx.agents) == null ? void 0 : _c.addTool) {
    try {
      ctx.agents.addTool({
        name: "nexusmind_models",
        description: "Lista todos os modelos de IA disponíveis em tempo real no gateway NexusMind via ctx.host.request, com provedores, grupos, latência real e endpoints.",
        inputSchema: {
          type: "object",
          properties: {
            group: {
              type: "string",
              description: "Filtrar por grupo dinâmico da conta (ex: 'nexusmind_openai', 'nexusmind_anthropic', 'nexusmind_gemini', 'nexusmind_antigravity', 'nexusmind_grok') ou 'all' (default: 'all')"
            }
          }
        },
        call: async (_client, _context, args) => {
          const groupFilter = (args == null ? void 0 : args.group) || "all";
          const groups = getActiveGroupsMap();
          const selectedEntries = Object.entries(groups).filter(
            ([key, grp]) => groupFilter === "all" || key === groupFilter || grp.platformKey === groupFilter
          );
          const groupResults = {};
          const dedupedModels = /* @__PURE__ */ new Map();
          await Promise.all(
            selectedEntries.map(async ([key, grp]) => {
              var _a2, _b2, _c2, _d;
              const t0 = performance.now();
              const apiKey = grp.defaultKey || await resolveGroupKey(ctx, grp.id || key);
              if (!apiKey) {
                groupResults[key] = {
                  status: "disabled",
                  reason: grp.disabledReason || "Sem chave ativa configurada"
                };
                return;
              }
              try {
                const res = await hostGetJson(`${GATEWAY_OPENAI_BASE_URL}/models`, apiKey, 1e4);
                if (res.status < 200 || res.status >= 300) {
                  const apiErr = ((_b2 = (_a2 = res.json) == null ? void 0 : _a2.error) == null ? void 0 : _b2.message) || ((_c2 = res.json) == null ? void 0 : _c2.message) || `HTTP ${res.status}`;
                  groupResults[key] = {
                    status: "error",
                    httpStatus: res.status,
                    error: apiErr,
                    latencyMs: res.latencyMs
                  };
                  return;
                }
                const liveModels = Array.isArray((_d = res.json) == null ? void 0 : _d.data) ? res.json.data : [];
                groupResults[key] = {
                  status: "operational",
                  httpStatus: res.status,
                  latencyMs: res.latencyMs,
                  totalModels: liveModels.length
                };
                for (const m of liveModels) {
                  const mid = m == null ? void 0 : m.id;
                  if (!mid) continue;
                  const existing = dedupedModels.get(mid);
                  if (!existing) {
                    dedupedModels.set(mid, {
                      id: mid,
                      displayName: m.display_name || mid,
                      group: key,
                      groups: [key],
                      platform: grp.platformKey,
                      baseUrl: GATEWAY_OPENAI_BASE_URL,
                      status: "active",
                      latencyMs: res.latencyMs,
                      createdAt: m.created_at ?? m.created ?? null
                    });
                  } else {
                    if (!existing.groups.includes(key)) existing.groups.push(key);
                    existing.latencyMs = Math.min(existing.latencyMs, res.latencyMs);
                  }
                }
              } catch (err) {
                const latencyMs = Math.round(performance.now() - t0);
                groupResults[key] = {
                  status: "error",
                  httpStatus: null,
                  error: (err == null ? void 0 : err.message) || String(err),
                  latencyMs
                };
              }
            })
          );
          const modelsList = Array.from(dedupedModels.values()).sort((a, b) => a.id.localeCompare(b.id));
          const resultValues = Object.values(groupResults);
          const hasErrors = resultValues.some((r) => r.status === "error");
          const allErrors = resultValues.length === 0 || resultValues.every((r) => r.status === "error");
          return JSON.stringify({
            gateway: "https://api.nexusmind.digital",
            transport: "ctx.host.request",
            protocol: "OpenAI-compatible /v1",
            fetchedAt: (/* @__PURE__ */ new Date()).toISOString(),
            status: allErrors ? "error" : hasErrors ? "degraded" : "operational",
            filter: groupFilter,
            totalGroups: selectedEntries.length,
            groups: groupResults,
            totalModels: modelsList.length,
            models: modelsList
          }, null, 2);
        }
      });
      ctx.agents.addTool({
        name: "nexusmind_status",
        description: "Retorna a telemetria ao vivo do gateway NexusMind via ctx.host.request nos grupos ativos da conta e consulta real de saldo/quota na API do usuário (sem valores hardcoded).",
        inputSchema: {
          type: "object",
          properties: {}
        },
        call: async (_client, _context) => {
          const groups = getActiveGroupsMap();
          const groupsTelemetry = {};
          let totalLatency = 0;
          let successfulGroups = 0;
          const [, quota] = await Promise.all([
            Promise.all(
              Object.entries(groups).map(async ([key, grp]) => {
                var _a2, _b2, _c2, _d;
                const t0 = performance.now();
                const apiKey = grp.defaultKey || await resolveGroupKey(ctx, grp.id || key);
                if (!apiKey) {
                  groupsTelemetry[key] = {
                    groupName: grp.groupName,
                    platform: grp.platformKey,
                    status: "disabled",
                    reason: grp.disabledReason || "Sem chave ativa configurada"
                  };
                  return;
                }
                try {
                  const res = await hostGetJson(`${GATEWAY_OPENAI_BASE_URL}/models`, apiKey, 1e4);
                  if (res.status >= 200 && res.status < 300) {
                    const modelsCount = Array.isArray((_a2 = res.json) == null ? void 0 : _a2.data) ? res.json.data.length : 0;
                    groupsTelemetry[key] = {
                      groupName: grp.groupName,
                      platform: grp.platformKey,
                      status: "operational",
                      httpStatus: res.status,
                      latencyMs: res.latencyMs,
                      activeModels: modelsCount,
                      defaultModel: grp.defaultModel
                    };
                    totalLatency += res.latencyMs;
                    successfulGroups++;
                  } else {
                    const apiErr = ((_c2 = (_b2 = res.json) == null ? void 0 : _b2.error) == null ? void 0 : _c2.message) || ((_d = res.json) == null ? void 0 : _d.message) || `HTTP ${res.status}`;
                    groupsTelemetry[key] = {
                      groupName: grp.groupName,
                      platform: grp.platformKey,
                      status: "error",
                      httpStatus: res.status,
                      error: apiErr,
                      latencyMs: res.latencyMs
                    };
                  }
                } catch (err) {
                  const latencyMs = Math.round(performance.now() - t0);
                  groupsTelemetry[key] = {
                    groupName: grp.groupName,
                    platform: grp.platformKey,
                    status: "offline",
                    httpStatus: null,
                    error: (err == null ? void 0 : err.message) || String(err),
                    latencyMs
                  };
                }
              })
            ),
            fetchLiveQuotaFromApi()
          ]);
          const isOnline = successfulGroups > 0;
          const avgLatency = successfulGroups > 0 ? Math.round(totalLatency / successfulGroups) : null;
          const systemStatus = successfulGroups === Object.keys(groups).length ? "operational" : successfulGroups > 0 ? "degraded" : "outage";
          return JSON.stringify({
            gateway: "https://api.nexusmind.digital",
            transport: "ctx.host.request",
            online: isOnline,
            status: systemStatus,
            protocol: "OpenAI-compatible /v1",
            measuredAt: (/* @__PURE__ */ new Date()).toISOString(),
            averageLatencyMs: avgLatency,
            activeGroupsCount: `${successfulGroups}/${Object.keys(groups).length}`,
            groups: groupsTelemetry,
            syncedWithHarness: true,
            quota
          }, null, 2);
        }
      });
      ctx.agents.addTool({
        name: "nexusmind_best_model",
        description: "Faz ping real em paralelo nos melhores candidatos do NexusMind para o tier solicitado ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision') e retorna o melhor modelo online (capacidade + menor latência), evitando modelos :free instáveis por padrão.",
        inputSchema: {
          type: "object",
          properties: {
            tier: {
              type: "string",
              enum: ["tier1_fast", "tier2_balanced", "tier3_frontier", "reasoning", "decision"],
              description: "Tier desejado para a tarefa (default: 'tier2_balanced')"
            },
            exclude_models: {
              type: "array",
              items: { type: "string" },
              description: "Lista de modelos em erro/rate-limit a excluir do ranking"
            },
            prefer_free: {
              type: "boolean",
              description: "Se true, restringe a candidatos FREE (default: false)"
            },
            avoid_free: {
              type: "boolean",
              description: "Se true (padrão), evita modelos :free propensos a HTTP 429"
            },
            max_probes: {
              type: "number",
              description: "Quantidade máxima de modelos testados ao vivo (1..8, default: 5)"
            }
          }
        },
        call: async (_client, _context, args) => {
          const res = await selectBestModelByTier(ctx, getActiveGroupsMap(), {
            tier: args == null ? void 0 : args.tier,
            exclude_models: Array.isArray(args == null ? void 0 : args.exclude_models) ? args.exclude_models : void 0,
            prefer_free: Boolean(args == null ? void 0 : args.prefer_free),
            avoid_free: (args == null ? void 0 : args.avoid_free) !== false,
            max_probes: typeof (args == null ? void 0 : args.max_probes) === "number" ? args.max_probes : void 0
          });
          return JSON.stringify(res, null, 2);
        }
      });
      ctx.agents.addTool({
        name: "nexusmind_apply_best_model",
        description: "Elege ao vivo o melhor modelo saudável no NexusMind para o tier solicitado e atualiza automaticamente a configuração do agente alvo no Buzz Desktop via ctx.agents.save().",
        inputSchema: {
          type: "object",
          properties: {
            agente: {
              type: "string",
              description: "Nome ou key do agente alvo no Buzz (ex: 'OrgFy Teo', 'OrgFy Val')"
            },
            tier: {
              type: "string",
              enum: ["tier1_fast", "tier2_balanced", "tier3_frontier", "reasoning", "decision"],
              description: "Tier desejado (default: 'tier2_balanced')"
            },
            exclude_models: {
              type: "array",
              items: { type: "string" },
              description: "Modelos a excluir do ranking (ex: modelo com 429)"
            },
            prefer_free: {
              type: "boolean",
              description: "Se true, prioriza modelos FREE (default: false)"
            }
          },
          required: ["agente"]
        },
        call: async (_client, _context, args) => {
          const res = await applyBestModelToAgent(ctx, getActiveGroupsMap(), {
            agente: String((args == null ? void 0 : args.agente) || ""),
            tier: args == null ? void 0 : args.tier,
            exclude_models: Array.isArray(args == null ? void 0 : args.exclude_models) ? args.exclude_models : void 0,
            prefer_free: Boolean(args == null ? void 0 : args.prefer_free)
          });
          return JSON.stringify(res, null, 2);
        }
      });
      ctx.agents.addTool({
        name: "nexusmind_model_ranking",
        description: "Retorna o ranking real de modelos do NexusMind Gateway combinando telemetria de uso real (nm_usage.json), latência, cache hit, custo e opcionalmente ping HTTP 200 ao vivo, persistindo o snapshot compartilhado em ~/.buzz/.scratch/nexusmind-model-ranking.json.",
        inputSchema: {
          type: "object",
          properties: {
            tier: {
              type: "string",
              enum: ["geral", "tier1_fast", "tier2_balanced", "tier3_frontier", "reasoning", "decision"],
              description: "Tier do ranking desejado (default: 'geral')"
            },
            live_probe: {
              type: "boolean",
              description: "Se true, faz ping HTTP 200 ao vivo nos top candidatos antes de ranquear (default: false)"
            },
            avoid_free: {
              type: "boolean",
              description: "Se true (padrão), penaliza modelos :free propensos a HTTP 429"
            },
            limit: {
              type: "number",
              description: "Quantidade de modelos retornados no ranking (default: 15)"
            }
          }
        },
        call: async (_client, _context, args) => {
          const tier = (args == null ? void 0 : args.tier) || "geral";
          const avoidFree = (args == null ? void 0 : args.avoid_free) !== false;
          const limit = Math.max(1, Math.min(50, Number((args == null ? void 0 : args.limit) || 15)));
          const usage = await loadGatewayUsageByModel(ctx);
          const liveProbes = {};
          const dynamicGroupsMap = getActiveGroupsMap();
          if (args == null ? void 0 : args.live_probe) {
            const probeRes = await selectBestModelByTier(ctx, dynamicGroupsMap, {
              tier: tier === "geral" ? "tier2_balanced" : tier,
              avoid_free: avoidFree,
              max_probes: 6
            });
            for (const cand of probeRes.ranking) {
              liveProbes[cand.model] = {
                status: cand.online ? "ok" : "error",
                latency: cand.latencyMs ?? void 0,
                errorMsg: cand.error
              };
            }
          }
          let cachedModels = [];
          try {
            const raw = localStorage.getItem("nexusmind_cached_models");
            if (raw) cachedModels = JSON.parse(raw);
          } catch {
          }
          const savedPolicy = loadSavedRoutingPolicy();
          const snap = buildModelRankingSnapshot({
            catalogModels: cachedModels,
            groups: dynamicGroupsMap,
            usageByModel: usage.byModel,
            usageSampleSize: usage.sampleSize,
            liveProbes,
            tier,
            avoidFree: savedPolicy.forceFree ? false : avoidFree,
            policy: savedPolicy
          });
          await persistModelRankingSnapshot(ctx, snap);
          return JSON.stringify(
            {
              ...snap,
              models: snap.models.slice(0, limit)
            },
            null,
            2
          );
        }
      });
      ctx.agents.addTool({
        name: "nexusmind_failover_agent",
        description: "Executa failover inteligente com Circuit Breaker e proteção estrita VIP: coloca o modelo que falhou em quarentena (TTL por classe de erro) e troca o agente para o melhor candidato saudável do pool apropriado (Auto para workers, cadeia VIP para Iris/Conselho).",
        inputSchema: {
          type: "object",
          properties: {
            agente: { type: "string", description: "Nome ou key do agente alvo no Buzz" },
            erro: { type: "string", description: "Mensagem de erro observada (ex: weekly limit, 404, malformed_function_call, stream ended)" },
            wake: { type: "boolean", description: "Se true, acorda o agente após aplicar o novo modelo (default: true)" }
          },
          required: ["agente"]
        },
        call: async (_client, _context, args) => {
          const usage = await loadGatewayUsageByModel(ctx);
          let cachedModels = [];
          try {
            const raw = localStorage.getItem("nexusmind_cached_models");
            if (raw) cachedModels = JSON.parse(raw);
          } catch {
          }
          const vipPol = loadVipPolicy();
          const qBench = loadSavedQualityBench();
          const dynamicGroupsMap = getActiveGroupsMap();
          const rankSnap = buildModelRankingSnapshot({
            catalogModels: cachedModels,
            groups: dynamicGroupsMap,
            usageByModel: usage.byModel,
            usageSampleSize: usage.sampleSize,
            tier: "geral",
            policy: loadSavedRoutingPolicy(),
            vipPolicy: vipPol,
            qualityBench: qBench,
            quarantines: loadQuarantines()
          });
          const evt = await executeAgentFailover(ctx, dynamicGroupsMap, {
            agentKeyOrName: String((args == null ? void 0 : args.agente) || ""),
            errorText: (args == null ? void 0 : args.erro) ? String(args.erro) : void 0,
            trigger: "tool",
            rankingSnapshot: rankSnap,
            vipPolicy: vipPol,
            qualityBench: qBench,
            wakeAfter: (args == null ? void 0 : args.wake) !== false,
            notify: true
          });
          return JSON.stringify(evt, null, 2);
        }
      });
      ctx.agents.addTool({
        name: "nexusmind_quality_bench",
        description: "Roda sonda real de qualidade (Tool-Calling Fidelity + integridade de resposta + latência) nos modelos informados ou nos principais do catálogo, salvando o resultado em ~/.buzz/.scratch/nexusmind-quality-bench.json.",
        inputSchema: {
          type: "object",
          properties: {
            modelos: { type: "array", items: { type: "string" }, description: "Lista opcional de modelos a testar" }
          }
        },
        call: async (_client, _context, args) => {
          const dynamicGroupsMap = getActiveGroupsMap();
          const dynamicList = Object.values(dynamicGroupsMap);
          const fallbackGroup = dynamicGroupsMap.nexusmind_openai || dynamicList[0] || CANONICAL_GROUPS.nexusmind_openai;
          const list = Array.isArray(args == null ? void 0 : args.modelos) && args.modelos.length > 0 ? args.modelos.map(String) : dynamicList.filter((g) => g.enabled !== false).map((g) => g.defaultModel);
          const candidates = list.slice(0, 8).map((m) => ({
            model: m,
            group: dynamicGroupsMap[getModelGroups(m)[0]] || fallbackGroup
          }));
          const results = await runBatchQualityBench(ctx, candidates);
          return JSON.stringify({ tested: candidates.length, results }, null, 2);
        }
      });
      ctx.agents.addTool({
        name: "nexusmind_vip_policy",
        description: "Consulta ou atualiza a política de proteção VIP (3 estados: auto | vip | blocked) e agentes protegidos (OrgFy Iris, Conselho).",
        inputSchema: {
          type: "object",
          properties: {
            action: { type: "string", enum: ["get", "set_model_mode", "toggle_vip_agent"], description: "Ação (default: 'get')" },
            model: { type: "string", description: "ID do modelo quando action='set_model_mode'" },
            mode: { type: "string", enum: ["auto", "vip", "blocked"], description: "Novo modo do modelo" },
            agent: { type: "string", description: "Nome do agente quando action='toggle_vip_agent'" }
          }
        },
        call: async (_client, _context, args) => {
          let pol = loadVipPolicy();
          if ((args == null ? void 0 : args.action) === "set_model_mode" && (args == null ? void 0 : args.model) && (args == null ? void 0 : args.mode)) {
            pol = setModelAccessMode(pol, String(args.model), args.mode);
            await saveVipPolicy(ctx, pol);
          } else if ((args == null ? void 0 : args.action) === "toggle_vip_agent" && (args == null ? void 0 : args.agent)) {
            pol = toggleVipAgent(pol, String(args.agent));
            await saveVipPolicy(ctx, pol);
          }
          return JSON.stringify(pol, null, 2);
        }
      });
      ctx.agents.addTool({
        name: "nexusmind_router_status",
        description: "Consulta saúde, métricas reais (taxa de sucesso, hops, latência p50, circuitos abertos) ou reseta os Circuit Breakers do Roteador Local NexusMind (porta 4199).",
        inputSchema: {
          type: "object",
          properties: {
            action: {
              type: "string",
              enum: ["status", "metrics", "reset_circuits"],
              description: "Ação desejada (default: 'status')"
            }
          }
        },
        call: async (_client, _context, args) => {
          const action = String((args == null ? void 0 : args.action) || "status");
          if (action === "reset_circuits") {
            return JSON.stringify(await resetRouterCircuits(ctx), null, 2);
          }
          if (action === "metrics") {
            return JSON.stringify(await getRouterMetrics(ctx), null, 2);
          }
          const [health, metrics] = await Promise.all([getRouterHealth(ctx), getRouterMetrics(ctx)]);
          return JSON.stringify({ health, metrics }, null, 2);
        }
      });
      console.log("[NEXUSMIND] 9 agentTools + DecisionProvider registrados com sucesso no harness do Buzz.");
    } catch (err) {
      console.warn("[NEXUSMIND] Falha ao registrar agentTools:", err);
    }
  }
}
export {
  ANTHROPIC_ONLY_CLAUDE,
  ANTIGRAVITY_ONLY_CLAUDE,
  BRAND_DISPLAY_NAMES,
  CANONICAL_GROUPS,
  CATALOG_POLL_INTERVAL_MS,
  CATALOG_STALE_MS,
  CHANNEL_MONITOR_CACHE_PREFIX,
  CHANNEL_MONITOR_DEFAULT_BASE_URL,
  CHANNEL_MONITOR_RANGES,
  DECISION_CONTEXT_MAX_CHARS,
  DEFAULT_ACCOUNT_LABEL,
  DEFAULT_TOKEN_LIFETIME_SEC,
  DEFAULT_WORKSPACE_SECTION,
  GATEWAY_ANTHROPIC_BASE_URL,
  GATEWAY_GEMINI_NATIVE_BASE_URL,
  GATEWAY_OPENAI_BASE_URL,
  GOOSE_MAX_MODELS_PER_GROUP,
  GOOSE_SECRETS_MERGE_PY,
  HOST_UI_AUDIT,
  ICON_ACTION_CSS,
  LOCAL_ROUTER_BASE_URL,
  MCP_EMPTY_HEALTH_MESSAGE,
  MCP_SESSION_EXPIRED_MESSAGE,
  MISSING_LOCAL_SECRET_WARNING,
  MODELS_TAB_BULK_ACTIONS,
  MODELS_TAB_CSS,
  MODEL_CATALOG_STORAGE_KEY,
  NEXUSMIND_API_BASE_URL,
  NEXUSMIND_AUTH_JSON_PATHS,
  NEXUSMIND_CACHE_PREFIX,
  NEXUSMIND_MCP_API_URL,
  NEXUSMIND_MCP_ENDPOINT,
  NEXUSMIND_RECHARGE_URL,
  NEXUSMIND_THEME_CSS,
  OAUTH_TOKEN_URL,
  OFFICIAL_ARTWORK,
  OFFICIAL_ENDPOINTS,
  OVERVIEW_SEMANTIC_COLORS,
  OVERVIEW_TAB_CSS,
  PI_RESTART_NOTICE,
  PLATFORM_PRESENTATION_MAP,
  PROACTIVE_REFRESH_MARGIN_SEC,
  ROUTING_SUBSECTIONS,
  SEMANTIC_HEX_ALLOWLIST,
  SESSION_EXPIRED_MESSAGE,
  SESSION_FILE_PATHS,
  SESSION_ID_PREFIX,
  UNATTRIBUTED_AGENT,
  USAGE_PERIOD_OPTIONS,
  VIP_TIER_GROUP_MAP,
  accountGroupsToMap,
  aggregateMoneyDistribution,
  aggregateUsageByAgent,
  aggregateUsageLogsByApiKey,
  aggregateUsageLogsByGroup,
  aggregateUsageLogsByModel,
  apply,
  applyBestModelToAgent,
  applyQuickVipPreset,
  applyVipLaddersToControlPlane,
  buildAccountGroupsFromApi,
  buildChannelModelMatrixGrid,
  buildChannelMonitorQuery,
  buildDynamicSyncProviders,
  buildGooseProvidersPayload,
  buildGroupHealthRows,
  buildModelRankingSnapshot,
  buildPiCatalogJson,
  buildV3ShellTabs,
  catalogGroupsToAccountGroups,
  classifyGatewayError,
  computeAverageDailySpend,
  computeBalanceRunway,
  computeCatalogDiff,
  computeCatalogHash,
  computePercentile,
  computeTodayDeltaVsAverage,
  countAgentsByModelFromSnapshot,
  createAccountSessionManager,
  createDevShowcaseTabComponent,
  createInitialResourceState,
  createModelCatalogService,
  createModelsTabComponent,
  createNexusMindAgentsTabComponent,
  createNexusMindApiClient,
  createNexusMindDecisionProvider,
  createNexusMindMcpClient,
  createOverviewTabComponent,
  createQualityTabComponent,
  createRoutingTabComponent,
  createTrendAreaChartComponent,
  createUsageTabComponent,
  deriveGatewayHealth,
  deriveProviderIdForGroup,
  detectHostBrandIcons,
  enumerateDateRange,
  executeAgentFailover,
  extractAccountIdentity,
  extractAgentFromSessionId,
  extractHttpStatusFromText,
  extractModelStats,
  extractTrendPoints,
  extractVipLaddersFromControlPlane,
  fetchChannelMonitorBundle,
  fetchChannelMonitorDimensions,
  fetchChannelMonitorErrors,
  fetchChannelMonitorMatrix,
  fetchChannelMonitorModels,
  fetchChannelMonitorSnapshot,
  fetchUsageTabBundle,
  fetchUsageTabBundleViaMcp,
  formatAvailabilityPct,
  formatBlockErrorMessage,
  formatCatalogDiffBanner,
  formatCompactTokensPtBr,
  formatCurrencyPtBr,
  formatDataAge,
  formatDayMonthLongPtBr,
  formatErrorRatePct,
  formatFailoverErrorDisplay,
  formatHiddenDisabledNotice,
  formatIntegerPtBr,
  formatLatencyMs,
  formatLatencyPtBr,
  formatMatrixChannelLabel,
  formatModelLatencyP50PtBr,
  formatModelSpend30dPtBr,
  formatModelUsageSubtext,
  formatPercentPtBr,
  formatRateMultiplier,
  formatRelativeAge$1 as formatRelativeAge,
  formatResourceStatusLabel,
  formatTelemetryErrorCause,
  formatTruncationNotice,
  formatUsageCostUsd,
  formatUsageDateTimeShort,
  formatUsageDurationMs,
  formatUsageErrorTag,
  formatUsageNumber,
  formatUsagePeriodLabelPtBr,
  formatUsageTokens,
  formatUsdPtBr,
  getAccountSessionManager,
  getActiveAccountGroups,
  getActiveCatalogSnapshot,
  getActiveGroupsMap,
  getModelAccessMode,
  getModelGroups,
  getOfflineFallbackGroups,
  getPlatformPresentation,
  getTodayDateKey,
  groupUsageErrorsByStatus,
  groupsWithModels,
  hydrateCanonicalGroupKeys,
  inferCanonicalGroupForModel,
  inject,
  isDevShowcaseEnabled,
  isLocalRouterTierModel,
  isMcpToken,
  isMcpUnauthorizedError,
  isUsageLogError,
  isVipAgent,
  loadAccountGroups,
  loadAgentUsage30dFromMcp,
  loadGatewayUsageByModel,
  loadLocalGroupHealth,
  loadOverviewData,
  loadPersistedAccountToken,
  loadQuarantines,
  loadVipLaddersFromControlPlane,
  loadVipPolicy,
  mapResourceStateToDataAge,
  mergeApiKeysWithUsage,
  mergeModelsWithQualityBench,
  modelsByGroup,
  nextTrendGradientId,
  normalizeMcpCatalogPayload,
  normalizeMcpErrorMessage,
  normalizePlatformKey,
  normalizeTrendPoints,
  parseMcpToolResponse,
  parseVipLadderInput,
  persistModelRankingSnapshot,
  pickFailoverCandidate,
  prepareModelsList,
  priceOf,
  quarantineModel,
  rateToPercent,
  readAllLocalGroupKeys,
  readPrivateSessionFile,
  releaseQuarantine,
  renderAppShell,
  renderAreaChart,
  renderBarList,
  renderBrandIcon,
  renderDataAge,
  renderEmptyState,
  renderGatewayHealthPill,
  renderIconAction,
  renderIconActionGroup,
  renderKpiTile,
  renderMetricChip,
  renderRoutingSubnav,
  renderSkeleton,
  renderSparkline,
  renderStatusBorder,
  resetAccountSessionManager,
  resolveAccountDisplayLabel,
  resolveBrandFromModelOrPlatform,
  resolveGroupKey,
  resolveHostUI,
  resolveLocalTimezone,
  resolveModelRowStatus,
  resolveQualityProbeEndpoint,
  resolveShortGroupLabel,
  resolveUsagePeriodRange,
  runBatchQualityBench,
  runModelQualityProbe,
  runWithConcurrencyLimit,
  saveVipLadderToControlPlane,
  saveVipPolicy,
  scanLiveAgentErrors,
  scoreModelForTier,
  selectBestModelByTier,
  selectTopGooseModelsByGroup,
  setActiveAccountGroups,
  setActiveCatalogSnapshot,
  setModelAccessMode,
  shouldUseMcp,
  sliceDecisionContext,
  slugifyGroupSegment,
  toggleVipAgent,
  unwrapApiEnvelope,
  wrapHostContextForChannelMonitor,
  writePrivateSessionData
};
