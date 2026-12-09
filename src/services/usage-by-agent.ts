/**
 * T147 — Agregador puro de custo, tokens, latência (p50/p95) e taxa de erro por agente Buzz.
 *
 * Paridade 1:1 com `scripts/usage_by_agent.py` e contrato `dto.UsageLog` do Sub2API
 * (`backend/internal/handler/dto/types.go`).
 */

export const SESSION_ID_PREFIX = "buzz-agent:";
export const UNATTRIBUTED_AGENT = "não atribuído";

export interface UsageLogEntry {
  id?: number;
  request_id?: string;
  model?: string;
  session_id?: string | null;
  input_tokens?: number | null;
  output_tokens?: number | null;
  cache_creation_tokens?: number | null;
  cache_read_tokens?: number | null;
  actual_cost?: number | null;
  total_cost?: number | null;
  duration_ms?: number | null;
  first_token_ms?: number | null;
  status_code?: number | null;
  http_status?: number | null;
  status?: string | null;
  is_error?: boolean | null;
  error?: string | Record<string, unknown> | null;
  created_at?: string;
}

export interface TokenBreakdown {
  input: number;
  output: number;
  cache_creation: number;
  cache_read: number;
  cache: number;
  total: number;
}

export interface LatencyPercentiles {
  p50: number | null;
  p95: number | null;
}

export interface AgentUsageSummary {
  agent: string;
  requests: number;
  error_count: number;
  error_rate: number;
  tokens: TokenBreakdown;
  actual_cost: number;
  total_cost: number;
  duration_ms: LatencyPercentiles;
  first_token_ms: LatencyPercentiles;
}

export interface UsageByAgentTotals {
  requests: number;
  error_count: number;
  error_rate: number;
  attributed_requests: number;
  unattributed_requests: number;
  tokens: TokenBreakdown;
  actual_cost: number;
  total_cost: number;
  duration_ms: LatencyPercentiles;
  first_token_ms: LatencyPercentiles;
}

export interface UsageByAgentReport {
  agents: AgentUsageSummary[];
  totals: UsageByAgentTotals;
}

interface MutableBucket {
  requests: number;
  errorCount: number;
  inputTokens: number;
  outputTokens: number;
  cacheCreationTokens: number;
  cacheReadTokens: number;
  actualCost: number;
  totalCost: number;
  durations: number[];
  firstTokens: number[];
}

export function extractAgentFromSessionId(sessionId?: string | null): string {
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

export function computePercentile(values: number[], p: number): number | null {
  if (!Array.isArray(values) || values.length === 0) return null;
  const ordered = [...values].sort((a, b) => a - b);
  const n = ordered.length;
  const idx = Math.max(0, Math.min(n - 1, Math.ceil((p / 100) * n) - 1));
  const val = ordered[idx];
  return Number.isInteger(val) ? val : Math.round(val * 1000) / 1000;
}

function toNonNegInt(value: unknown): number {
  if (typeof value === "boolean" || value == null) return 0;
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.trunc(num);
}

function toNonNegFloat(value: unknown): number {
  if (typeof value === "boolean" || value == null) return 0;
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return num;
}

function toOptionalMs(value: unknown): number | null {
  if (typeof value === "boolean" || value == null) return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}

function round6(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

export function isUsageLogError(entry: UsageLogEntry): boolean {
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

function createBucket(): MutableBucket {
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
    firstTokens: [],
  };
}

function accumulate(bucket: MutableBucket, entry: UsageLogEntry): void {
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

function finalizeBucket(bucket: MutableBucket): Omit<AgentUsageSummary, "agent"> {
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
      total: totalTokens,
    },
    actual_cost: round6(bucket.actualCost),
    total_cost: round6(bucket.totalCost),
    duration_ms: {
      p50: computePercentile(bucket.durations, 50),
      p95: computePercentile(bucket.durations, 95),
    },
    first_token_ms: {
      p50: computePercentile(bucket.firstTokens, 50),
      p95: computePercentile(bucket.firstTokens, 95),
    },
  };
}

export function aggregateUsageByAgent(logs: readonly UsageLogEntry[]): UsageByAgentReport {
  const buckets = new Map<string, MutableBucket>();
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

  const agents: AgentUsageSummary[] = Array.from(buckets.entries()).map(([agent, bucket]) => ({
    agent,
    ...finalizeBucket(bucket),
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
      unattributed_requests: unattributedRequests,
    },
  };
}
