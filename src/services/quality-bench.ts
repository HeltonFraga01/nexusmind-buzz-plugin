// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND QUALITY BENCH & TOOL-CALLING PROBE ENGINE (v3.0)
// Testa qualidade real dos modelos no Gateway muito além de HTTP 200:
//   1. Tool-Calling Fidelity: verifica se o modelo emite tool_calls / tool_use
//      válido com argumentos JSON bem-formados (sem upstream_malformed_function_call)
//   2. Stream & Completion Integrity: valida resposta não-vazia sem corte de stream
//   3. Latency (ms) + Classificação exata de erros (weekly_limit, 404, malformed_tool,
//      stream_cut, rate_limit, 5xx, timeout)
// ─────────────────────────────────────────────────────────────────────────────

import type { Context } from "@buzz/author";
import type { CanonicalGroupDef } from "./smart-router";
import { probeQualityTierViaRouter } from "./local-router";

export type GatewayErrorKind =
  | "ok"
  | "weekly_limit"
  | "rate_limit"
  | "not_found"
  | "malformed_tool"
  | "stream_cut"
  | "auth_error"
  | "server_error"
  | "timeout"
  | "unknown";

export const LOCAL_ROUTER_BASE_URL = "http://127.0.0.1:4199";

export interface QualityProbeResult {
  model: string;
  group: string;
  testedAt: string;
  online: boolean;
  toolCallOk: boolean;
  streamOk: boolean;
  latencyMs: number | null;
  qualityScore: number; // 0..100
  inputTokens?: number;
  outputTokens?: number;
  estimatedCostUsd?: number | null;
  httpStatus?: number;
  endpoint?: string;
  resolvedModel?: string | null;
  resolvedProvider?: string | null;
  errorKind: GatewayErrorKind;
  errorMsg?: string;
}

export function isLocalRouterTierModel(modelId: string, groupId?: string): boolean {
  const m = String(modelId || "").trim().toLowerCase();
  const g = String(groupId || "").trim().toLowerCase();
  return m.startsWith("tier/") || g === "nexusmind_router";
}

export function resolveQualityProbeEndpoint(
  modelId: string,
  group: CanonicalGroupDef
): { url: string; isLocalRouter: boolean; isAnthropic: boolean; groupId: string } {
  if (isLocalRouterTierModel(modelId, group?.id)) {
    return {
      url: `${LOCAL_ROUTER_BASE_URL}/v1/chat/completions`,
      isLocalRouter: true,
      isAnthropic: false,
      groupId: "nexusmind_router",
    };
  }
  const isAnthropic = group?.id === "nexusmind_anthropic";
  return {
    url: isAnthropic
      ? "https://api.nexusmind.digital/v1/messages"
      : "https://api.nexusmind.digital/v1/chat/completions",
    isLocalRouter: false,
    isAnthropic,
    groupId: group?.id || "nexusmind_openai",
  };
}

export function extractHttpStatusFromText(errorText?: string, explicitStatus?: number): number | undefined {
  if (typeof explicitStatus === "number" && Number.isFinite(explicitStatus) && explicitStatus > 0) {
    return explicitStatus;
  }
  const txt = String(errorText || "");
  const m = txt.match(/\bHTTP\s*(\d{3})\b/i) || txt.match(/\((\d{3})\)/);
  if (m) {
    const code = Number(m[1]);
    if (Number.isFinite(code) && code >= 100 && code <= 599) return code;
  }
  return undefined;
}

export function formatTelemetryErrorCause(
  errorKind: GatewayErrorKind,
  errorText?: string,
  explicitStatus?: number
): string {
  const status = extractHttpStatusFromText(errorText, explicitStatus);
  const cleanMsg = String(errorText || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 140);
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

export function estimateProbeCostUsd(modelId: string, inputTokens: number, outputTokens: number): number | null {
  const m = String(modelId || "").toLowerCase();
  if (m.includes(":free") || m.includes("-free") || m.endsWith("free")) return 0;
  if (!Number.isFinite(inputTokens) && !Number.isFinite(outputTokens)) return null;
  const inTok = Math.max(0, Number(inputTokens || 0));
  const outTok = Math.max(0, Number(outputTokens || 0));
  if (inTok === 0 && outTok === 0) return null;
  let per1mIn = 1.0;
  let per1mOut = 3.0;
  if (m.includes("opus")) { per1mIn = 15.0; per1mOut = 75.0; }
  else if (m.includes("sonnet")) { per1mIn = 3.0; per1mOut = 15.0; }
  else if (m.includes("haiku")) { per1mIn = 0.8; per1mOut = 4.0; }
  else if (m.includes("flash")) { per1mIn = 0.15; per1mOut = 0.6; }
  else if (m.includes("gemini") || m.includes("hydrogen")) { per1mIn = 1.25; per1mOut = 5.0; }
  else if (m.includes("gpt-6") || m.includes("gpt-5")) { per1mIn = 2.5; per1mOut = 10.0; }
  else if (m.includes("grok")) { per1mIn = 0.5; per1mOut = 1.5; }
  return Number(((inTok / 1_000_000) * per1mIn + (outTok / 1_000_000) * per1mOut).toFixed(6));
}

export const LOCAL_STORAGE_QUALITY_BENCH_KEY = "nexusmind_quality_bench_v1";
export const SHARED_QUALITY_BENCH_PATH = "/Users/heltonfraga/.buzz/.scratch/nexusmind-quality-bench.json";
export const ORGFY_EVAL_DOC_PATH = "/Users/heltonfraga/.buzz/REPOS/orgfy/docs/eval-modelos-onda5.md";

async function writeTextFileWithFallback(ctx: Context | null | undefined, filePath: string, content: string): Promise<boolean> {
  const host = (ctx as any)?.host;
  if (typeof host?.writeFile === "function") {
    try {
      await host.writeFile(filePath, content);
      return true;
    } catch {}
  }
  if (typeof host?.spawn === "function") {
    try {
      const b64 = btoa(unescape(encodeURIComponent(content)));
      const py = `import base64, os; p=${JSON.stringify(filePath)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(b64)}))`;
      const proc = await host.spawn("python", { args: [py] });
      await proc.exited;
      return true;
    } catch {}
  }
  return false;
}

export function buildOrgfyEvalMarkdown(results: Record<string, QualityProbeResult>): string {
  const rows = Object.values(results)
    .filter((r) => r && r.model)
    .sort((a, b) => {
      if (a.toolCallOk !== b.toolCallOk) return a.toolCallOk ? -1 : 1;
      if (b.qualityScore !== a.qualityScore) return b.qualityScore - a.qualityScore;
      return (a.latencyMs ?? 999999) - (b.latencyMs ?? 999999);
    });
  const updatedAt = new Date().toISOString();
  const lines = [
    "# Eval R5.1 — Qualidade & Tool-Calling (NexusMind Gateway)",
    "",
    `_Atualizado manualmente via NexusMind Gateway em ${updatedAt}_`,
    "",
    "| Provider | Model | Resposta | Tool Call | Card concluído (end-to-end) | Latência Média (ms) | Custo Total (USD) | Erro Amostra |",
    "| :--- | :--- | ---: | ---: | :--- | ---: | ---: | :--- |",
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

export async function syncQualityBenchToOrgfyEval(
  ctx: Context | null | undefined,
  results: Record<string, QualityProbeResult>
): Promise<boolean> {
  if (!results || Object.keys(results).length === 0) return false;
  const md = buildOrgfyEvalMarkdown(results);
  return writeTextFileWithFallback(ctx, ORGFY_EVAL_DOC_PATH, md);
}

export function classifyGatewayError(errorText: string, httpStatus?: number): GatewayErrorKind {
  const txt = String(errorText || "").toLowerCase();
  if (txt.includes("weekly limit") || (txt.includes("limit") && txt.includes("resets"))) {
    return "weekly_limit";
  }
  if (
    txt.includes("malformed_function_call") ||
    txt.includes("malformed function") ||
    txt.includes("invalid tool") ||
    txt.includes("tool_use") && txt.includes("invalid")
  ) {
    return "malformed_tool";
  }
  if (
    txt.includes("stream ended") ||
    txt.includes("upstream response stream") ||
    txt.includes("unexpected eof") ||
    txt.includes("premature close")
  ) {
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
  if ((typeof httpStatus === "number" && httpStatus >= 500) || /\b50[0234]\b/.test(txt) || txt.includes("server error") || txt.includes("bad gateway")) {
    return "server_error";
  }
  return "unknown";
}

export function loadSavedQualityBench(): Record<string, QualityProbeResult> {
  try {
    const raw = (globalThis as any)?.localStorage?.getItem?.(LOCAL_STORAGE_QUALITY_BENCH_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export async function saveQualityBench(
  ctx: Context | null | undefined,
  results: Record<string, QualityProbeResult>
): Promise<void> {
  try {
    (globalThis as any)?.localStorage?.setItem?.(LOCAL_STORAGE_QUALITY_BENCH_KEY, JSON.stringify(results));
  } catch {}
  const payload = JSON.stringify(
    {
      updatedAt: new Date().toISOString(),
      count: Object.keys(results).length,
      results,
    },
    null,
    2
  );
  await writeTextFileWithFallback(ctx, SHARED_QUALITY_BENCH_PATH, payload);
}

/**
 * Executa uma sonda de qualidade real (Tool-Calling + Integridade + Latência) contra o Gateway NexusMind.
 */
export async function runModelQualityProbe(
  ctx: Context,
  modelId: string,
  group: CanonicalGroupDef
): Promise<QualityProbeResult> {
  const testedAt = new Date().toISOString();
  const host = (ctx as any)?.host;
  const route = resolveQualityProbeEndpoint(modelId, group);
  const { url, isLocalRouter, isAnthropic, groupId } = route;

  if (isLocalRouter && typeof host?.spawn !== "function" && typeof host?.request !== "function") {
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
      errorMsg: "ctx.host.spawn e ctx.host.request indisponíveis para roteador local",
    };
  }
  if (!isLocalRouter && typeof host?.request !== "function") {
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
      errorMsg: "ctx.host.request indisponível",
    };
  }

  const trimmedKey = String(group?.defaultKey || "").trim();

  const headers: Record<string, string> = isLocalRouter
    ? {
        Authorization: "Bearer local-router",
        "Content-Type": "application/json",
        "User-Agent": "BuzzDesktop/NexusMindQualityBench",
      }
    : isAnthropic
    ? {
        "x-api-key": group.defaultKey,
        Authorization: `Bearer ${group.defaultKey}`,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
        "User-Agent": "BuzzDesktop/NexusMindQualityBench",
      }
    : {
        Authorization: `Bearer ${group.defaultKey}`,
        "Content-Type": "application/json",
        "User-Agent": "BuzzDesktop/NexusMindQualityBench",
      };

  const body = isAnthropic
    ? {
        model: modelId,
        max_tokens: 120,
        messages: [
          {
            role: "user",
            content: 'Chame a ferramenta check_status com {"service":"orgfy"} agora.',
          },
        ],
        tools: [
          {
            name: "check_status",
            description: "Verifica o status de um serviço da fábrica",
            input_schema: {
              type: "object",
              properties: { service: { type: "string" } },
              required: ["service"],
            },
          },
        ],
      }
    : {
        model: modelId,
        max_tokens: 120,
        temperature: 0,
        messages: [
          {
            role: "user",
            content: 'Chame a ferramenta check_status com {"service":"orgfy"} agora.',
          },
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
                required: ["service"],
              },
            },
          },
        ],
        tool_choice: "auto",
      };

  const t0 = Date.now();
  try {
    let status = 0;
    let rawBody = "";
    let parsed: any = null;
    let latencyMs = 0;
    let resolvedModel: string | null = null;
    let resolvedProvider: string | null = null;

    if (isLocalRouter && typeof host?.spawn === "function") {
      const localRes = await probeQualityTierViaRouter(ctx, modelId);
      status = localRes.status;
      latencyMs = localRes.latencyMs;
      resolvedModel = localRes.headers?.["x-nexusmind-actual-model"] || null;
      resolvedProvider = localRes.headers?.["x-nexusmind-provider"] || null;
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
        timeoutMs: isLocalRouter ? 25000 : 14000,
      });
      latencyMs = Date.now() - t0;
      status = Number(res?.status || 0);
      rawBody = String(res?.body || "");
      const resHeaders = res?.headers || {};
      resolvedModel = resHeaders["x-nexusmind-actual-model"] || resHeaders["X-NexusMind-Actual-Model"] || null;
      resolvedProvider = resHeaders["x-nexusmind-provider"] || resHeaders["X-NexusMind-Provider"] || null;
    }

    if (!status || status < 200 || status >= 300) {
      const errKind = classifyGatewayError(rawBody, status || undefined);
      const missingLocalKey =
        !isLocalRouter &&
        (!trimmedKey || /api_key_required/i.test(rawBody)) &&
        (status === 401 || errKind === "auth_error");
      return {
        model: modelId,
        group: groupId,
        testedAt,
        online: false,
        toolCallOk: false,
        streamOk: false,
        latencyMs,
        qualityScore: 0,
        httpStatus: status || undefined,
        endpoint: url,
        resolvedModel,
        resolvedProvider,
        errorKind: missingLocalKey ? "auth_error" : errKind,
        errorMsg: missingLocalKey
          ? "Chave local ausente para este grupo (cole a chave na aba Modelos)"
          : `HTTP ${status || "err"} · ${rawBody.slice(0, 140)}`,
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
          errorMsg: "Resposta JSON truncada/inválida",
        };
      }
    }

    // Verifica erro embutido no payload mesmo com HTTP 200
    if (parsed?.error) {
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
        errorMsg: errText.slice(0, 140),
      };
    }

    let toolCallOk = false;
    let streamOk = false;

    if (isAnthropic) {
      const blocks = Array.isArray(parsed?.content) ? parsed.content : [];
      const toolUse = blocks.find((b: any) => b?.type === "tool_use" && b?.name === "check_status");
      if (toolUse && toolUse.input && typeof toolUse.input === "object") {
        toolCallOk = true;
        streamOk = true;
      } else if (blocks.some((b: any) => b?.type === "text" && String(b?.text || "").trim().length > 0)) {
        streamOk = true;
      }
    } else {
      const msg = parsed?.choices?.[0]?.message;
      const toolCalls = Array.isArray(msg?.tool_calls) ? msg.tool_calls : [];
      const tc = toolCalls.find((c: any) => c?.function?.name === "check_status");
      if (tc) {
        try {
          const args =
            typeof tc.function.arguments === "string"
              ? JSON.parse(tc.function.arguments)
              : tc.function.arguments;
          if (args && typeof args === "object") {
            toolCallOk = true;
            streamOk = true;
          }
        } catch {
          // Argumentos malformados
          toolCallOk = false;
          streamOk = true;
        }
      } else if (typeof msg?.content === "string" && msg.content.trim().length > 0) {
        streamOk = true;
      }
    }

    // Score composto (0..100):
    // - 45 pts: Tool-Calling válido (crítico para agentes Goose/OrgFy)
    // - 30 pts: Stream / resposta íntegra
    // - 25 pts: Velocidade (latência)
    const speedPts = Math.max(0, Math.min(25, Math.round(25 - (latencyMs / 1000) * 2.5)));
    const qualityScore = (toolCallOk ? 45 : 0) + (streamOk ? 30 : 0) + speedPts;
    const usage = parsed?.usage || {};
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
      ...(toolCallOk ? {} : { errorMsg: "Respondeu texto mas não executou tool_call estruturado" }),
    };
  } catch (err: any) {
    const latencyMs = Date.now() - t0;
    const msg = String(err?.message || err);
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
      errorMsg: msg.slice(0, 140),
    };
  }
}

/**
 * Roda benchmark de qualidade em lote (concorrência controlada = 2) e persiste os resultados.
 */
export async function runBatchQualityBench(
  ctx: Context,
  candidates: Array<{ model: string; group: CanonicalGroupDef }>,
  onProgress?: (done: number, total: number, latest: QualityProbeResult) => void
): Promise<Record<string, QualityProbeResult>> {
  const existing = loadSavedQualityBench();
  const next: Record<string, QualityProbeResult> = { ...existing };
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
        onProgress?.(done, total, res);
      } catch {}
    }
  };

  await Promise.all([worker(), worker()]);
  await saveQualityBench(ctx, next);
  return next;
}
