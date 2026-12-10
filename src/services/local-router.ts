/**
 * Serviço de controle e observabilidade do NexusMind Local Router (porta 4199).
 * 100% compatível com o manifest HTTPS-only do Buzz Desktop:
 * toda comunicação local usa ctx.host.spawn("python") + scripts/local_router.py CLI,
 * sem precisar declarar origens HTTP não-HTTPS em networkOrigins.
 */

export const LOCAL_ROUTER_HOST = "127.0.0.1";
export const LOCAL_ROUTER_PORT = 4199;
export const LOCAL_ROUTER_BASE_URL = `http://${LOCAL_ROUTER_HOST}:${LOCAL_ROUTER_PORT}`;
export const LOCAL_ROUTER_SCRIPT_PATH = "~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/local_router.py";
export const LOCAL_ROUTER_TELEMETRY_PATH = "~/.buzz/.scratch/router-telemetry.jsonl";

export interface RouterCircuitInfo {
  remaining_sec: number;
  reason: string;
}

export interface RouterQuarantineInfo {
  model: string;
  provider: string;
  reason: string;
  httpStatus?: number | null;
  strikes: number;
  remaining_sec: number;
  until?: string | null;
}

export interface RouterHealthResponse {
  online: boolean;
  service?: string;
  version?: string;
  pid?: number;
  uptime_sec?: number;
  stats?: {
    total_requests: number;
    ok_requests: number;
    fallback_recoveries: number;
    vip_sticky_recoveries?: number;
    failed_requests: number;
  };
  open_circuits: Record<string, RouterCircuitInfo>;
  open_provider_circuits: Record<string, RouterCircuitInfo>;
  quarantined_models?: Record<string, RouterQuarantineInfo>;
  vip_sticky_policy?: {
    tier: string;
    retries: number;
    delay_sec: number;
  };
  discovery_report?: {
    ok?: boolean;
    error?: string | null;
    errorMessage?: string | null;
    tlsErrorCount?: number;
    tlsErrors?: Array<{ provider?: string; platform?: string; detail?: string }>;
    updatedAt?: string;
    totalCatalog4Apis?: number;
    activeCandidates?: number;
    testedNow?: number;
    approvedCount?: number;
    autoApprovedCount?: number;
    vipApprovedCount?: number;
    apis?: Array<{
      provider: string;
      platform: string;
      online: boolean;
      rawCount: number;
      approvedCount?: number;
      error?: string | null;
      errorDetail?: string | null;
    }>;
  } | null;
  manualTierGroups?: string[];
  tierFallbackGroups: Record<string, Array<{ model: string; provider: string; score?: number; manual?: boolean }>>;
  error?: string;
}

export interface RouterTelemetryEvent {
  ts: string;
  requested_model: string;
  actual_model: string | null;
  provider: string | null;
  hop: number;
  sticky_attempt?: number;
  status: number;
  stream?: boolean;
  latency_ms: number;
  total_latency_ms?: number;
  failed_attempts?: Array<{
    model: string;
    provider?: string;
    status: number;
    error?: string;
  }>;
}

export interface RouterMetricsResponse {
  online: boolean;
  window_size: number;
  ok_count: number;
  failed_count: number;
  success_rate_pct: number;
  hops_recovered: number;
  p50_latency_ms: number;
  by_tier: Record<string, number>;
  by_model: Record<string, number>;
  absorbed_errors: Record<string, number>;
  open_circuits: Record<string, RouterCircuitInfo>;
  open_provider_circuits: Record<string, RouterCircuitInfo>;
  quarantined_models?: Record<string, RouterQuarantineInfo>;
  recent_events: RouterTelemetryEvent[];
}

export interface TierProbeResult {
  tier: string;
  ok: boolean;
  status: number;
  actualModel: string | null;
  provider: string | null;
  hop: number;
  latencyMs: number;
  error?: string;
}

function parseJsonSafe(raw: string | undefined | null): any {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function runRouterCliArgs(ctx: any, cliArgs: string[]): Promise<{ code: number; stdout: string }> {
  if (!ctx?.host?.spawn) {
    throw new Error("ctx.host.spawn indisponível neste runtime.");
  }
  const pyCode = [
    "import os, sys, subprocess",
    "script = os.path.expanduser('~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/local_router.py')",
    `cmd = [sys.executable, script] + ${JSON.stringify(cliArgs)}`,
    "res = subprocess.run(cmd, capture_output=True, text=True)",
    "print(res.stdout or res.stderr)",
    "sys.exit(res.returncode)",
  ].join("\n");

  let stdout = "";
  const proc = await ctx.host.spawn("python", {
    args: [pyCode],
    onStdout: (chunk: string) => {
      stdout += chunk;
    },
  });
  const code = Number(await proc.exited);
  return { code, stdout: stdout.trim() };
}

export async function getRouterHealth(ctx: any): Promise<RouterHealthResponse> {
  try {
    const { stdout } = await runRouterCliArgs(ctx, ["--health-json"]);
    const wrap = parseJsonSafe(stdout);
    const data = wrap?.body;
    if (wrap?.ok && wrap?.status === 200 && data?.ok) {
      return {
        online: true,
        service: data.service,
        version: data.version || "2.0",
        pid: data.pid,
        uptime_sec: data.uptime_sec,
        stats: data.stats,
        open_circuits: data.open_circuits || {},
        open_provider_circuits: data.open_provider_circuits || {},
        quarantined_models: data.quarantined_models || {},
        vip_sticky_policy: data.vip_sticky_policy,
        discovery_report: data.discovery_report || null,
        manualTierGroups: Array.isArray(data.manualTierGroups) ? data.manualTierGroups : [],
        tierFallbackGroups: data.tierFallbackGroups || {},
      };
    }
    return {
      online: false,
      open_circuits: {},
      open_provider_circuits: {},
      quarantined_models: {},
      tierFallbackGroups: {},
      error: wrap?.error || "Roteador local offline na porta 4199",
    };
  } catch (err: any) {
    return {
      online: false,
      open_circuits: {},
      open_provider_circuits: {},
      quarantined_models: {},
      tierFallbackGroups: {},
      error: err?.message || "Roteador local offline na porta 4199",
    };
  }
}

export async function getRouterMetrics(ctx: any): Promise<RouterMetricsResponse> {
  try {
    const { stdout } = await runRouterCliArgs(ctx, ["--metrics-json"]);
    const wrap = parseJsonSafe(stdout);
    const data = wrap?.body;
    if (wrap?.ok && wrap?.status === 200 && data?.ok) {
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
        quarantined_models: data.quarantined_models || {},
        recent_events: Array.isArray(data.recent_events) ? data.recent_events : [],
      };
    }
  } catch {}

  // Fallback offline: lê ~/.buzz/.scratch/router-telemetry.jsonl diretamente via host.readFile
  if (typeof ctx?.host?.readFile === "function") {
    for (const p of [
      LOCAL_ROUTER_TELEMETRY_PATH,
      "/Users/heltonfraga/.buzz/.scratch/router-telemetry.jsonl",
    ]) {
      try {
        const raw = await ctx.host.readFile(p);
        if (!raw) continue;
        const text = typeof raw === "string" ? raw : new TextDecoder().decode(raw);
        const lines = text.split("\n").filter((l) => l.trim().length > 0).slice(-300);
        const events: RouterTelemetryEvent[] = [];
        for (const l of lines) {
          const parsed = parseJsonSafe(l);
          if (parsed) events.push(parsed);
        }
        const okCount = events.filter((e) => Number(e.status) === 200).length;
        const hops = events.filter((e) => Number(e.status) === 200 && Number(e.hop) > 0).length;
        const lats = events.map((e) => Number(e.latency_ms || 0)).filter((n) => n > 0).sort((a, b) => a - b);
        const p50 = lats.length > 0 ? lats[Math.floor(lats.length / 2)] : 0;
        const byTier: Record<string, number> = {};
        const byModel: Record<string, number> = {};
        const absorbed: Record<string, number> = {};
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
          success_rate_pct: events.length > 0 ? Math.round((okCount / events.length) * 10000) / 100 : 100,
          hops_recovered: hops,
          p50_latency_ms: p50,
          by_tier: byTier,
          by_model: byModel,
          absorbed_errors: absorbed,
          open_circuits: {},
          open_provider_circuits: {},
          recent_events: events.slice(-20).reverse(),
        };
      } catch {}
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
    recent_events: [],
  };
}

export function formatQuarantineRemaining(remainingSec: number): string {
  const sec = Math.max(0, Math.round(Number(remainingSec) || 0));
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  const remS = sec % 60;
  if (mins < 60) return remS > 0 ? `${mins}m ${remS}s` : `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remM = mins % 60;
  return remM > 0 ? `${hrs}h ${remM}m` : `${hrs}h`;
}

export async function quarantineRouterModels(
  ctx: any,
  models: Array<string | { model: string; provider?: string; reason?: string; httpStatus?: number; ttlSec?: number }>,
  reason = "manual_error_quarantine"
): Promise<{
  ok: boolean;
  count: number;
  message: string;
  quarantined_models?: Record<string, RouterQuarantineInfo>;
  offlineFallback?: boolean;
}> {
  if (!Array.isArray(models) || models.length === 0) {
    return { ok: false, count: 0, message: "Nenhum modelo informado para quarentena." };
  }
  try {
    const payload = JSON.stringify({ models, reason });
    const { stdout } = await runRouterCliArgs(ctx, ["--quarantine-models", payload]);
    const wrap = parseJsonSafe(stdout);
    const data = wrap?.body;
    if (wrap?.ok && wrap?.status === 200 && data?.ok) {
      const count = Number(data.count ?? (Array.isArray(data.quarantined) ? data.quarantined.length : models.length));
      return {
        ok: true,
        count,
        quarantined_models: data.quarantined_models || {},
        offlineFallback: Boolean(wrap.offline_fallback),
        message: `${count} modelo(s) colocado(s) em quarentena temporária (reavaliação automática a cada 5 min).`,
      };
    }
    return { ok: false, count: 0, message: wrap?.error || "Falha ao colocar modelos em quarentena." };
  } catch (err: any) {
    return { ok: false, count: 0, message: err?.message || "Roteador local não respondeu." };
  }
}

export async function releaseRouterQuarantine(
  ctx: any,
  modelId: string
): Promise<{
  ok: boolean;
  released: boolean;
  message: string;
  quarantined_models?: Record<string, RouterQuarantineInfo>;
}> {
  const mid = String(modelId || "").trim();
  if (!mid) {
    return { ok: false, released: false, message: "Modelo não informado." };
  }
  try {
    const { stdout } = await runRouterCliArgs(ctx, ["--release-quarantine", mid]);
    const wrap = parseJsonSafe(stdout);
    const data = wrap?.body;
    if (wrap?.ok && wrap?.status === 200 && data?.ok) {
      return {
        ok: true,
        released: Boolean(data.released),
        quarantined_models: data.quarantined_models || {},
        message: `Modelo ${mid} liberado da quarentena.`,
      };
    }
    return { ok: false, released: false, message: wrap?.error || `Falha ao soltar ${mid} da quarentena.` };
  } catch (err: any) {
    return { ok: false, released: false, message: err?.message || "Roteador local não respondeu." };
  }
}

export async function resetRouterCircuits(ctx: any): Promise<{ ok: boolean; message: string }> {
  try {
    const { stdout } = await runRouterCliArgs(ctx, ["--reset-circuits"]);
    const wrap = parseJsonSafe(stdout);
    const data = wrap?.body;
    if (wrap?.ok && wrap?.status === 200 && data?.ok) {
      return {
        ok: true,
        message: `Circuitos limpos: ${data.models_cleared ?? 0} modelo(s) e ${data.providers_cleared ?? 0} provedor(es).`,
      };
    }
    return { ok: false, message: wrap?.error || "Falha ao limpar circuitos." };
  } catch (err: any) {
    return { ok: false, message: err?.message || "Roteador local não respondeu." };
  }
}

export async function startOrRestartLocalRouter(ctx: any): Promise<{ ok: boolean; message: string }> {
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
        message: `Roteador Local v${health.version || "2.0"} ativo na porta ${LOCAL_ROUTER_PORT} (PID ${health.pid || "-"}).`,
      };
    }
    return {
      ok: false,
      message: "Processo disparado, mas /health ainda não respondeu. Verifique ~/.buzz/.scratch/local-router.log.",
    };
  } catch (err: any) {
    return { ok: false, message: `Erro ao iniciar roteador: ${err?.message || String(err)}` };
  }
}

export async function stopLocalRouter(ctx: any): Promise<{ ok: boolean; message: string }> {
  try {
    const { code } = await runRouterCliArgs(ctx, ["--stop-daemon"]);
    return code === 0
      ? { ok: true, message: "Roteador local parado." }
      : { ok: false, message: `Falha ao parar roteador (exit ${code}).` };
  } catch (err: any) {
    return { ok: false, message: `Erro ao parar roteador: ${err?.message || String(err)}` };
  }
}

export async function registerRouterProviderViaPlugin(ctx: any): Promise<{ ok: boolean; message: string }> {
  try {
    const { code, stdout } = await runRouterCliArgs(ctx, ["--register-provider"]);
    if (code === 0) {
      return { ok: true, message: "Provedor nexusmind_router registrado no Goose e no Pi." };
    }
    return { ok: false, message: `Falha ao registrar provedor (exit ${code}): ${stdout.slice(0, 140)}` };
  } catch (err: any) {
    return { ok: false, message: `Erro ao registrar provedor: ${err?.message || String(err)}` };
  }
}

export function formatDiscoveryTlsError(
  report: RouterHealthResponse["discovery_report"] | any
): string | null {
  if (!report || typeof report !== "object") return null;
  const apis = Array.isArray(report.apis) ? report.apis : [];
  const tlsApis = apis.filter((a: any) => a?.error === "tls");
  const hasTls =
    report.error === "tls" ||
    Number(report.tlsErrorCount || 0) > 0 ||
    tlsApis.length > 0;
  if (!hasTls) return null;
  if (typeof report.errorMessage === "string" && report.errorMessage.trim()) {
    return report.errorMessage.trim();
  }
  const providers = tlsApis
    .map((a: any) => a?.platform || a?.provider)
    .filter(Boolean);
  const suffix = providers.length > 0 ? ` (${providers.join(", ")})` : "";
  return `Falha de certificado TLS ao consultar o gateway NexusMind${suffix}. Verifique certifi ou /etc/ssl/cert.pem no macOS.`;
}

export async function runRouterDiscoveryEval(
  ctx: any,
  options: { maxModels?: number; force?: boolean } = {}
): Promise<{ ok: boolean; message: string; report?: any }> {
  try {
    const cliArgs = ["--discover-and-eval", "--max-models", String(options.maxModels ?? 80)];
    if (options.force) cliArgs.push("--force");
    const { code, stdout } = await runRouterCliArgs(ctx, cliArgs);
    const parsed = parseJsonSafe(stdout);
    const tlsErr = formatDiscoveryTlsError(parsed);
    if (tlsErr) {
      return { ok: false, report: parsed, message: tlsErr };
    }
    if (code === 0 && parsed?.ok) {
      return {
        ok: true,
        report: parsed,
        message: `Descoberta 4 APIs concluída: ${parsed.totalCatalog4Apis ?? 0} modelos no catálogo, ${parsed.activeCandidates ?? 0} ativos, ${parsed.approvedCount ?? 0} aprovados (${parsed.autoApprovedCount ?? 0} Auto · ${parsed.vipApprovedCount ?? 0} VIP).`,
      };
    }
    return { ok: false, report: parsed || undefined, message: `Falha na descoberta/eval (exit ${code}): ${stdout.slice(0, 140)}` };
  } catch (err: any) {
    return { ok: false, message: `Erro ao descobrir/testar modelos: ${err?.message || String(err)}` };
  }
}

export async function installRouterLaunchAgent(ctx: any): Promise<{ ok: boolean; message: string }> {
  try {
    const { code, stdout } = await runRouterCliArgs(ctx, ["--install-launchagent"]);
    const parsed = parseJsonSafe(stdout);
    if (code === 0 && parsed?.ok) {
      return {
        ok: true,
        message: parsed.loaded
          ? `LaunchAgent instalado e ativo (${parsed.label}). Sobrevive a reinícios do Mac.`
          : `Plist gravado em ${parsed.plist_path}. Execute launchctl bootstrap se necessário.`,
      };
    }
    return { ok: false, message: `Falha ao instalar LaunchAgent (exit ${code}).` };
  } catch (err: any) {
    return { ok: false, message: `Erro ao instalar LaunchAgent: ${err?.message || String(err)}` };
  }
}

export async function testRouterTier(ctx: any, tierId: string): Promise<TierProbeResult> {
  const t0 = Date.now();
  try {
    const { stdout } = await runRouterCliArgs(ctx, ["--probe-tier", tierId]);
    const wrap = parseJsonSafe(stdout);
    const headers = wrap?.headers || {};
    return {
      tier: tierId,
      ok: Boolean(wrap?.ok && wrap?.status === 200),
      status: Number(wrap?.status || 0),
      actualModel: headers["x-nexusmind-actual-model"] || null,
      provider: headers["x-nexusmind-provider"] || null,
      hop: Number(headers["x-nexusmind-fallback-hop"] || 0),
      latencyMs: Number(wrap?.latency_ms || Date.now() - t0),
      error: wrap?.ok ? undefined : String(wrap?.error || `HTTP ${wrap?.status || "ERR"}`).slice(0, 140),
    };
  } catch (err: any) {
    return {
      tier: tierId,
      ok: false,
      status: 0,
      actualModel: null,
      provider: null,
      hop: 0,
      latencyMs: Date.now() - t0,
      error: err?.message || "Falha de comunicação com roteador local",
    };
  }
}

export interface RouterQualityProbeResponse {
  ok: boolean;
  status: number;
  body: any;
  headers: Record<string, string>;
  latencyMs: number;
  error?: string;
}

export async function probeQualityTierViaRouter(
  ctx: any,
  tierId: string
): Promise<RouterQualityProbeResponse> {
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
      error: stdout ? stdout.slice(0, 180) : "Resposta inválida do roteador local",
    };
  }
  return {
    ok: Boolean(wrap.ok && Number(wrap.status) >= 200 && Number(wrap.status) < 300),
    status: Number(wrap.status || 0),
    body: wrap.body,
    headers: wrap.headers || {},
    latencyMs: Number(wrap.latency_ms || Date.now() - t0),
    error: wrap.error ? String(wrap.error) : undefined,
  };
}

export async function saveManualTierLadder(
  ctx: any,
  groupKey: string,
  entries: Array<{ model: string; provider: string }>
): Promise<{ ok: boolean; message: string }> {
  try {
    const { code, stdout } = await runRouterCliArgs(ctx, [
      "--set-tier-ladder",
      groupKey,
      JSON.stringify(entries),
    ]);
    const parsed = parseJsonSafe(stdout);
    if (code === 0 && parsed?.ok) {
      return {
        ok: true,
        message: `Escada manual salva para ${groupKey} (${entries.length} modelo${entries.length === 1 ? "" : "s"}). Roteador atualizado ao vivo.`,
      };
    }
    return { ok: false, message: parsed?.error || `Falha ao salvar escada (exit ${code}): ${stdout.slice(0, 140)}` };
  } catch (err: any) {
    return { ok: false, message: `Erro ao salvar escada manual: ${err?.message || String(err)}` };
  }
}

export async function clearManualTierLadder(
  ctx: any,
  groupKey: string
): Promise<{ ok: boolean; message: string }> {
  try {
    const { code, stdout } = await runRouterCliArgs(ctx, ["--clear-tier-ladder", groupKey]);
    const parsed = parseJsonSafe(stdout);
    if (code === 0 && parsed?.ok) {
      return {
        ok: true,
        message: `Tier ${groupKey} restaurado para ordenação automática.`,
      };
    }
    return { ok: false, message: parsed?.error || `Falha ao restaurar tier (exit ${code}).` };
  } catch (err: any) {
    return { ok: false, message: `Erro ao restaurar tier: ${err?.message || String(err)}` };
  }
}

export interface ModelQualificationResult {
  ok: boolean;
  model: string;
  provider: string;
  online: boolean;
  toolCallOk: boolean;
  schemaFidelity: number;
  evalApproved: boolean;
  evalScore: number;
  tierScores?: Record<string, number>;
  latencyMs: number | null;
  policyState?: string;
  qualifiedTiers: string[];
  error?: string | null;
  testedAt?: string;
}

export async function qualifyModelForTier(
  ctx: any,
  modelId: string,
  providerId: string
): Promise<ModelQualificationResult> {
  try {
    const { code, stdout } = await runRouterCliArgs(ctx, ["--qualify-model", modelId, providerId]);
    const parsed = parseJsonSafe(stdout);
    if (code === 0 && parsed?.ok) {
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
        testedAt: parsed.testedAt,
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
      error: parsed?.error || `Falha na qualificação (exit ${code}): ${stdout.slice(0, 120)}`,
    };
  } catch (err: any) {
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
      error: err?.message || "Erro ao executar teste de qualificação",
    };
  }
}
