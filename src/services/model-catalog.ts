// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND DYNAMIC MODEL CATALOG SERVICE (T181)
// Fonte única de verdade para o catálogo vivo do plugin (chaves → grupos →
// modelos → preço efetivo → saúde de contas).
//
// - Primário: ferramenta MCP `user_get_model_catalog` com `if_none_match=<hash>`
// - Fallback (servidor antigo sem a tool): `user_list_api_keys` + `user_list_groups`
//   + `GET /v1/models` por chave com segredo local neste computador.
//   Chave sem segredo local aparece com aviso "chave sem segredo neste computador"
//   e ação de colar a chave uma vez (nunca zero silencioso).
// - Disparo: abertura (>5 min), intervalo (10 min), botão Sincronizar (force),
//   ou criação/edição/colagem de chave (force). Single-flight (1 sync por vez).
// - Pós-sync: reescreve `catalog.json` do Pi (contrato T176/T177) e provedores
//   do Goose apenas quando o hash mudou, calcula diff visível e inclui aviso de
//   reinício do Buzz quando o diff afeta o Pi (EXTENSIONS.md Seção 4 / host.mjs:1081).
// ─────────────────────────────────────────────────────────────────────────────

import {
  type ApiKeyDto,
  type GroupDto,
  type HostRequestOptions,
  type HostRequestResponse,
  type KeyValueStorage,
} from "./nexusmind-api";
import {
  createNexusMindMcpClient,
  isMcpToolNotFoundError,
  type NexusMindMcpClient,
} from "./nexusmind-mcp";
import {
  type AccountGroup,
  GATEWAY_ANTHROPIC_BASE_URL,
  GATEWAY_GEMINI_NATIVE_BASE_URL,
  GATEWAY_OPENAI_BASE_URL,
  deriveProviderIdForGroup,
  getPlatformPresentation,
  normalizePlatformKey,
} from "./account-groups";
import {
  diffNewLocalSecrets,
  extractActiveGroupSecrets,
  persistLocalGroupSecrets,
  syncAccountGroupKeysViaMcp,
  type ActiveGroupsFilter,
} from "./group-keys-sync";

export const MODEL_CATALOG_STORAGE_KEY = "nm_model_catalog_snapshot_v1";
export const CATALOG_STALE_MS = 5 * 60 * 1000; // 5 minutos
export const CATALOG_POLL_INTERVAL_MS = 10 * 60 * 1000; // 10 minutos
export const MISSING_LOCAL_SECRET_WARNING = "chave sem segredo neste computador";
export const PI_RESTART_NOTICE = "as mudanças nos modelos entram em vigor depois de reiniciar o Buzz";

export type CatalogPriceSource =
  | "litellm"
  | "models.dev"
  | "openrouter"
  | "override"
  | "channel"
  | "none";

export interface CatalogModelPrice {
  input_per_mtok: number | null;
  output_per_mtok: number | null;
  cache_read_per_mtok: number | null;
  cache_write_per_mtok: number | null;
  source: CatalogPriceSource;
  effective_multiplier: number;
}

export interface CatalogModelEntry {
  id: string;
  name?: string;
  price: CatalogModelPrice;
  context_window: number | null;
  max_output: number | null;
  input: string[];
  reasoning: boolean | null;
  available: boolean;
  thinking_levels?: string[];
  tier?: string | null;
}

export interface CatalogKeySummary {
  id: number;
  name: string;
  status: string;
  key_hint: string;
  group_id: number | null;
  expires_at: string | null;
  has_local_secret: boolean;
}

export interface CatalogGroupEndpoints {
  openai?: string;
  anthropic?: string;
  gemini?: string;
}

export interface CatalogGroupAccounts {
  active: number;
  rate_limited: number;
  error: number;
}

export interface CatalogGroupEntry {
  id: number;
  provider_id: string;
  name: string;
  platform: string;
  rate_multiplier: number;
  has_key: boolean;
  has_local_secret: boolean;
  warning: string | null;
  needs_key_paste: boolean;
  endpoints: CatalogGroupEndpoints;
  accounts: CatalogGroupAccounts | null;
  models: CatalogModelEntry[];
  keys: CatalogKeySummary[];
}

export interface ModelCatalogSnapshot {
  generated_at: string;
  synced_at: string;
  hash: string;
  source: "mcp" | "fallback" | "cache";
  keys: CatalogKeySummary[];
  groups: CatalogGroupEntry[];
}

export interface CatalogPriceChange {
  modelId: string;
  beforeInput: number | null;
  afterInput: number | null;
  beforeOutput: number | null;
  afterOutput: number | null;
}

export interface CatalogGroupDiff {
  groupId: number;
  providerId: string;
  groupName: string;
  modelsAdded: string[];
  modelsRemoved: string[];
  priceChanges: CatalogPriceChange[];
  becameUnavailable: string[];
  becameAvailable: string[];
}

export interface ModelCatalogDiff {
  hasChanges: boolean;
  affectsPi: boolean;
  groupsAdded: Array<{ id: number; providerId: string; name: string; modelCount: number }>;
  groupsRemoved: Array<{ id: number; providerId: string; name: string }>;
  keysAdded: Array<{ id: number; name: string; groupId: number | null }>;
  keysRemoved: Array<{ id: number; name: string; groupId: number | null }>;
  groupDiffs: CatalogGroupDiff[];
  totalModelsAdded: number;
  totalModelsRemoved: number;
  totalPriceChanges: number;
  totalUnavailable: number;
}

export interface PiCatalogModelSpec {
  id: string;
  name: string;
  contextWindow?: number;
  maxTokens?: number;
  reasoning?: boolean;
  thinkingLevels?: string[];
  input?: string[];
  cost?: {
    input: number;
    output: number;
    cacheRead?: number;
    cacheWrite?: number;
  };
  tier?: string;
}

export interface PiCatalogProviderSpec {
  id: string;
  name: string;
  api: "anthropic-messages" | "openai-completions" | "openai-responses";
  baseUrl: string;
  models: PiCatalogModelSpec[];
}

export interface PiCatalogFile {
  version: 1;
  generatedAt: string;
  source: string;
  providers: PiCatalogProviderSpec[];
}

export interface GooseCustomProviderModelSpec {
  name: string;
  context_limit?: number;
  input_token_cost?: number;
  output_token_cost?: number;
}

export interface GooseCustomProviderFile {
  name: string;
  engine: "openai" | "anthropic";
  display_name: string;
  description: string;
  api_key_env: string;
  base_url: string;
  models: GooseCustomProviderModelSpec[];
  supports_streaming: boolean;
  requires_auth: boolean;
}

export interface CatalogWriteResult {
  piWritten: boolean;
  gooseWritten: boolean;
  piPath?: string | null;
  goosePaths?: string[];
  error?: string | null;
}

export type CatalogTargetWriter = (payload: {
  snapshot: ModelCatalogSnapshot;
  piCatalog: PiCatalogFile;
  gooseProviders: Record<string, GooseCustomProviderFile>;
}) => Promise<CatalogWriteResult>;

export type CatalogSyncReason = "open" | "interval" | "manual" | "key_change";

export interface CatalogSyncResult {
  status: "updated" | "unchanged" | "fresh" | "error";
  reason: CatalogSyncReason;
  source: "mcp" | "fallback" | "cache" | "none";
  unchanged: boolean;
  filesWritten: boolean;
  snapshot: ModelCatalogSnapshot | null;
  diff: ModelCatalogDiff;
  banner: string | null;
  keySyncWarning?: string | null;
  writeResult: CatalogWriteResult | null;
  error?: string | null;
}

export interface ModelCatalogContext {
  host?: {
    request?: (opts: HostRequestOptions) => Promise<HostRequestResponse>;
    readFile?: (path: string) => Promise<string | Uint8Array>;
    writeFile?: (path: string, content: string) => Promise<void>;
    spawn?: (...args: any[]) => Promise<any>;
  };
}

export interface LocalKeyEntry {
  providerId?: string;
  groupId?: number | null;
  keyId?: number | null;
  secret: string;
}

export interface ModelCatalogServiceOptions {
  mcpClient?: NexusMindMcpClient;
  mcpUrl?: string;
  getToken?: () => string | null | undefined | Promise<string | null | undefined>;
  getLocalKeys?: () =>
    | Record<string, string>
    | LocalKeyEntry[]
    | Promise<Record<string, string> | LocalKeyEntry[]>;
  /** T204: busca /keys da conta logada para sincronizar segredos automaticamente */
  fetchAccountKeys?: () => Promise<Partial<ApiKeyDto>[] | null | undefined>;
  /** T216b: sincroniza chaves de todos os grupos da conta via MCP (user_list_api_keys + user_reveal_api_key / user_create_api_key) */
  syncGroupKeysViaMcp?: boolean;
  /** T216c: grupos ativos na UI autorizados para criação automática de chaves (inativos nunca criam automaticamente) */
  getActiveGroups?: () =>
    | ActiveGroupsFilter
    | null
    | undefined
    | Promise<ActiveGroupsFilter | null | undefined>;
  /** T204/T216b: persiste segredos descobertos com permissão 0600 (nunca localStorage) */
  saveLocalKeys?: (secretsByProvider: Record<string, string>) => Promise<unknown>;
  /** T214: verifica e repara integridade do pacote Pi e auth.json mesmo quando o hash do catálogo não mudou */
  verifyPackageIntegrity?: (snapshot: ModelCatalogSnapshot) => Promise<boolean | { repaired?: boolean }>;
  storage?: KeyValueStorage | null;
  targetWriter?: CatalogTargetWriter;
  piAgentDir?: string;
  gooseConfigDir?: string;
  sourceVersion?: string;
  staleMs?: number;
  pollIntervalMs?: number;
  now?: () => number;
  forceFallback?: boolean;
}

// ── Estado global do último snapshot ativo (para seletores diretos) ───────────
let activeCatalogSnapshot: ModelCatalogSnapshot | null = null;

export function setActiveCatalogSnapshot(snapshot: ModelCatalogSnapshot | null): void {
  activeCatalogSnapshot = snapshot;
}

export function getActiveCatalogSnapshot(): ModelCatalogSnapshot | null {
  return activeCatalogSnapshot;
}

// ── SHA-256 puro em TypeScript (sem dependências externas; funciona em Browser e Node) ──
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function utf8Bytes(str: string): Uint8Array {
  if (typeof TextEncoder !== "undefined") {
    return new TextEncoder().encode(str);
  }
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i++) {
    let c = str.charCodeAt(i);
    if (c < 0x80) bytes.push(c);
    else if (c < 0x800) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
    else bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
  }
  return new Uint8Array(bytes);
}

export function sha256Hex(input: string): string {
  const bytes = utf8Bytes(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
      const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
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
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((n) => n.toString(16).padStart(8, "0"))
    .join("");
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((v) => stableStringify(v)).join(",")}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(",")}}`;
}

export function computeCatalogHash(payload: {
  keys: CatalogKeySummary[];
  groups: CatalogGroupEntry[];
}): string {
  const canonical = {
    keys: [...payload.keys]
      .sort((a, b) => a.id - b.id)
      .map((k) => ({
        id: k.id,
        name: k.name,
        status: k.status,
        group_id: k.group_id,
        expires_at: k.expires_at,
      })),
    groups: [...payload.groups]
      .sort((a, b) => a.id - b.id || a.provider_id.localeCompare(b.provider_id))
      .map((g) => ({
        id: g.id,
        provider_id: g.provider_id,
        name: g.name,
        platform: g.platform,
        rate_multiplier: g.rate_multiplier,
        has_key: g.has_key,
        has_local_secret: g.has_local_secret,
        accounts: g.accounts,
        models: [...g.models]
          .sort((a, b) => a.id.localeCompare(b.id))
          .map((m) => ({
            id: m.id,
            price: m.price,
            context_window: m.context_window,
            max_output: m.max_output,
            input: [...m.input].sort(),
            reasoning: m.reasoning,
            available: m.available,
          })),
      })),
  };
  return sha256Hex(stableStringify(canonical));
}

// ── Helpers de normalização (zero números inventados) ─────────────────────────
function toNullableFiniteNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function toPositiveFiniteNumber(val: unknown, fallback = 1): number {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function normalizePriceSource(raw: unknown): CatalogPriceSource {
  const s = String(raw || "").trim().toLowerCase();
  if (
    s === "litellm" ||
    s === "models.dev" ||
    s === "openrouter" ||
    s === "override" ||
    s === "channel" ||
    s === "none"
  ) {
    return s;
  }
  return "none";
}

function normalizeModelPrice(rawPrice: any, groupMultiplier: number): CatalogModelPrice {
  if (!rawPrice || typeof rawPrice !== "object") {
    return {
      input_per_mtok: null,
      output_per_mtok: null,
      cache_read_per_mtok: null,
      cache_write_per_mtok: null,
      source: "none",
      effective_multiplier: groupMultiplier,
    };
  }
  const source = normalizePriceSource(rawPrice.source);
  const input = toNullableFiniteNumber(rawPrice.input_per_mtok);
  const output = toNullableFiniteNumber(rawPrice.output_per_mtok);
  const cacheRead = toNullableFiniteNumber(rawPrice.cache_read_per_mtok);
  const cacheWrite = toNullableFiniteNumber(rawPrice.cache_write_per_mtok);
  const effectiveMultiplier = toPositiveFiniteNumber(rawPrice.effective_multiplier, groupMultiplier);

  if (source === "none" || (input === null && output === null)) {
    return {
      input_per_mtok: null,
      output_per_mtok: null,
      cache_read_per_mtok: null,
      cache_write_per_mtok: null,
      source: "none",
      effective_multiplier: effectiveMultiplier,
    };
  }

  return {
    input_per_mtok: input,
    output_per_mtok: output,
    cache_read_per_mtok: cacheRead,
    cache_write_per_mtok: cacheWrite,
    source,
    effective_multiplier: effectiveMultiplier,
  };
}

function normalizeModelEntry(rawModel: any, groupMultiplier: number): CatalogModelEntry | null {
  const id = String(typeof rawModel === "string" ? rawModel : rawModel?.id || "").trim();
  if (!id) return null;
  const obj = typeof rawModel === "object" && rawModel !== null ? rawModel : {};

  const inputArr = Array.isArray(obj.input)
    ? obj.input.map((v: unknown) => String(v || "").trim()).filter(Boolean)
    : [];
  const thinkingArr = Array.isArray(obj.thinking_levels)
    ? obj.thinking_levels.map((v: unknown) => String(v || "").trim()).filter(Boolean)
    : undefined;

  return {
    id,
    ...(typeof obj.name === "string" && obj.name.trim() ? { name: obj.name.trim() } : {}),
    price: normalizeModelPrice(obj.price, groupMultiplier),
    context_window: toNullableFiniteNumber(obj.context_window ?? obj.contextWindow),
    max_output: toNullableFiniteNumber(obj.max_output ?? obj.maxTokens),
    input: inputArr,
    reasoning: typeof obj.reasoning === "boolean" ? obj.reasoning : null,
    available: typeof obj.available === "boolean" ? obj.available : true,
    ...(thinkingArr && thinkingArr.length > 0 ? { thinking_levels: thinkingArr } : {}),
    ...(typeof obj.tier === "string" && obj.tier.trim() ? { tier: obj.tier.trim() } : {}),
  };
}

function buildLocalKeyIndex(rawLocalKeys: Record<string, string> | LocalKeyEntry[] | null | undefined): {
  byProviderId: Map<string, string>;
  byGroupId: Map<number, string>;
  byKeyId: Map<number, string>;
} {
  const byProviderId = new Map<string, string>();
  const byGroupId = new Map<number, string>();
  const byKeyId = new Map<number, string>();

  if (!rawLocalKeys) {
    return { byProviderId, byGroupId, byKeyId };
  }

  if (Array.isArray(rawLocalKeys)) {
    for (const entry of rawLocalKeys) {
      const secret = String(entry?.secret || "").trim();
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

function maskKeyHint(rawKey: string | null | undefined, existingHint?: string | null): string {
  if (existingHint && String(existingHint).trim()) return String(existingHint).trim();
  const s = String(rawKey || "").trim();
  if (!s) return "";
  if (s.length <= 10) return `${s.slice(0, 3)}…`;
  return `${s.slice(0, 6)}…${s.slice(-4)}`;
}

/**
 * Normaliza resposta da tool MCP `user_get_model_catalog` (contrato T179) para
 * `ModelCatalogSnapshot`.
 */
export function normalizeMcpCatalogPayload(
  raw: any,
  opts: {
    localKeys?: Record<string, string> | LocalKeyEntry[] | null;
    nowIso?: string;
    source?: "mcp" | "fallback" | "cache";
  } = {}
): ModelCatalogSnapshot {
  const nowIso = opts.nowIso || new Date().toISOString();
  const localIdx = buildLocalKeyIndex(opts.localKeys);
  const rawKeys: any[] = Array.isArray(raw?.keys) ? raw.keys : [];
  const rawGroups: any[] = Array.isArray(raw?.groups) ? raw.groups : [];

  const usedProviderIds = new Set<string>();
  const providerIdByGroupId = new Map<number, string>();

  // Pré-calcula provider_id determinístico para cada grupo
  const sortedRawGroups = [...rawGroups].sort((a, b) => Number(a?.id ?? 0) - Number(b?.id ?? 0));
  for (const rg of sortedRawGroups) {
    const gid = Number(rg?.id);
    if (!Number.isFinite(gid)) continue;
    const explicitProvider = typeof rg?.provider_id === "string" && rg.provider_id.trim()
      ? rg.provider_id.trim()
      : null;
    if (explicitProvider && !usedProviderIds.has(explicitProvider)) {
      usedProviderIds.add(explicitProvider);
      providerIdByGroupId.set(gid, explicitProvider);
    } else {
      const derived = deriveProviderIdForGroup(
        { id: gid, name: String(rg?.name || ""), platform: String(rg?.platform || "") },
        usedProviderIds
      );
      providerIdByGroupId.set(gid, derived);
    }
  }

  const keys: CatalogKeySummary[] = rawKeys
    .filter((k) => k && typeof k === "object")
    .map((k) => {
      const id = Number(k.id);
      const gid = typeof k.group_id === "number" && Number.isFinite(k.group_id) ? k.group_id : null;
      const providerId = gid !== null ? providerIdByGroupId.get(gid) : undefined;
      const hasLocalSecret = Boolean(
        localIdx.byKeyId.has(id) ||
          (gid !== null && localIdx.byGroupId.has(gid)) ||
          (providerId && localIdx.byProviderId.has(providerId))
      );
      return {
        id: Number.isFinite(id) ? id : 0,
        name: String(k.name || "").trim() || `Chave #${id}`,
        status: String(k.status || "active").trim().toLowerCase(),
        key_hint: maskKeyHint(null, k.key_hint),
        group_id: gid,
        expires_at: typeof k.expires_at === "string" ? k.expires_at : null,
        has_local_secret: hasLocalSecret,
      };
    });

  const keysByGroupId = new Map<number, CatalogKeySummary[]>();
  for (const k of keys) {
    if (k.group_id === null) continue;
    const list = keysByGroupId.get(k.group_id) || [];
    list.push(k);
    keysByGroupId.set(k.group_id, list);
  }

  const groups: CatalogGroupEntry[] = sortedRawGroups
    .filter((g) => g && typeof g === "object")
    .map((g) => {
      const gid = Number(g.id);
      const name = String(g.name || "").trim() || `Grupo #${gid}`;
      const platform = normalizePlatformKey(g.platform, name);
      const providerId =
        providerIdByGroupId.get(gid) ||
        deriveProviderIdForGroup({ id: gid, name, platform }, usedProviderIds);
      const rateMultiplier = toPositiveFiniteNumber(g.rate_multiplier, 1);
      const groupKeys = keysByGroupId.get(gid) || [];
      const hasActiveKey = groupKeys.some((k) => k.status === "active");
      const hasKey = typeof g.has_key === "boolean" ? g.has_key : hasActiveKey;

      const hasLocalSecret = Boolean(
        localIdx.byProviderId.has(providerId) ||
          localIdx.byGroupId.has(gid) ||
          groupKeys.some((k) => k.has_local_secret)
      );

      const needsKeyPaste = hasKey && !hasLocalSecret;
      const warning = needsKeyPaste ? MISSING_LOCAL_SECRET_WARNING : null;

      const rawModels: any[] = Array.isArray(g.models) ? g.models : [];
      const dedupedModels = new Map<string, CatalogModelEntry>();
      for (const rm of rawModels) {
        const normalized = normalizeModelEntry(rm, rateMultiplier);
        if (normalized && !dedupedModels.has(normalized.id)) {
          dedupedModels.set(normalized.id, normalized);
        }
      }

      const rawEndpoints = g.endpoints && typeof g.endpoints === "object" ? g.endpoints : {};
      const endpoints: CatalogGroupEndpoints = {
        openai: typeof rawEndpoints.openai === "string" && rawEndpoints.openai.trim()
          ? rawEndpoints.openai.trim()
          : GATEWAY_OPENAI_BASE_URL,
        anthropic: typeof rawEndpoints.anthropic === "string" && rawEndpoints.anthropic.trim()
          ? rawEndpoints.anthropic.trim()
          : GATEWAY_ANTHROPIC_BASE_URL,
        ...(typeof rawEndpoints.gemini === "string" && rawEndpoints.gemini.trim()
          ? { gemini: rawEndpoints.gemini.trim() }
          : platform === "gemini"
          ? { gemini: GATEWAY_GEMINI_NATIVE_BASE_URL }
          : {}),
      };

      const rawAccounts = g.accounts && typeof g.accounts === "object" ? g.accounts : null;
      const accounts: CatalogGroupAccounts | null = rawAccounts
        ? {
            active: Math.max(0, Number(rawAccounts.active) || 0),
            rate_limited: Math.max(0, Number(rawAccounts.rate_limited) || 0),
            error: Math.max(0, Number(rawAccounts.error) || 0),
          }
        : null;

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
        keys: groupKeys,
      };
    });

  const serverHash = typeof raw?.hash === "string" && raw.hash.trim() ? raw.hash.trim() : "";
  const hash = serverHash || computeCatalogHash({ keys, groups });
  const generatedAt =
    typeof raw?.generated_at === "string" && raw.generated_at.trim()
      ? raw.generated_at.trim()
      : nowIso;

  return {
    generated_at: generatedAt,
    synced_at: nowIso,
    hash,
    source: opts.source ?? "mcp",
    keys,
    groups,
  };
}

// ── Diff Engine & Banner Formatter ────────────────────────────────────────────
export function createEmptyCatalogDiff(): ModelCatalogDiff {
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
    totalUnavailable: 0,
  };
}

function pricesDiffer(a: CatalogModelPrice, b: CatalogModelPrice): boolean {
  return (
    a.input_per_mtok !== b.input_per_mtok ||
    a.output_per_mtok !== b.output_per_mtok ||
    a.cache_read_per_mtok !== b.cache_read_per_mtok ||
    a.cache_write_per_mtok !== b.cache_write_per_mtok ||
    a.source !== b.source
  );
}

export function computeCatalogDiff(
  prev: ModelCatalogSnapshot | null | undefined,
  next: ModelCatalogSnapshot
): ModelCatalogDiff {
  if (!prev) {
    const groupsAdded = next.groups.map((g) => ({
      id: g.id,
      providerId: g.provider_id,
      name: g.name,
      modelCount: g.models.length,
    }));
    const keysAdded = next.keys.map((k) => ({ id: k.id, name: k.name, groupId: k.group_id }));
    const totalModelsAdded = next.groups.reduce((acc, g) => acc + g.models.length, 0);
    const totalUnavailable = next.groups.reduce(
      (acc, g) => acc + g.models.filter((m) => !m.available).length,
      0
    );
    const hasChanges = groupsAdded.length > 0 || keysAdded.length > 0 || totalModelsAdded > 0;
    return {
      hasChanges,
      affectsPi: totalModelsAdded > 0 || groupsAdded.length > 0,
      groupsAdded,
      groupsRemoved: [],
      keysAdded,
      keysRemoved: [],
      groupDiffs: [],
      totalModelsAdded,
      totalModelsRemoved: 0,
      totalPriceChanges: 0,
      totalUnavailable,
    };
  }

  const prevGroupsById = new Map<number, CatalogGroupEntry>();
  for (const g of prev.groups) prevGroupsById.set(g.id, g);
  const nextGroupsById = new Map<number, CatalogGroupEntry>();
  for (const g of next.groups) nextGroupsById.set(g.id, g);

  const prevKeysById = new Map<number, CatalogKeySummary>();
  for (const k of prev.keys) prevKeysById.set(k.id, k);
  const nextKeysById = new Map<number, CatalogKeySummary>();
  for (const k of next.keys) nextKeysById.set(k.id, k);

  const groupsAdded: ModelCatalogDiff["groupsAdded"] = [];
  const groupsRemoved: ModelCatalogDiff["groupsRemoved"] = [];
  const keysAdded: ModelCatalogDiff["keysAdded"] = [];
  const keysRemoved: ModelCatalogDiff["keysRemoved"] = [];
  const groupDiffs: CatalogGroupDiff[] = [];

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
        modelCount: ng.models.length,
      });
      totalModelsAdded += ng.models.length;
      totalUnavailable += ng.models.filter((m) => !m.available).length;
      continue;
    }

    const prevModels = new Map<string, CatalogModelEntry>();
    for (const m of pg.models) prevModels.set(m.id, m);
    const nextModels = new Map<string, CatalogModelEntry>();
    for (const m of ng.models) nextModels.set(m.id, m);

    const modelsAdded: string[] = [];
    const modelsRemoved: string[] = [];
    const priceChanges: CatalogPriceChange[] = [];
    const becameUnavailable: string[] = [];
    const becameAvailable: string[] = [];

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
            afterOutput: nm.price.output_per_mtok,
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

    if (
      modelsAdded.length > 0 ||
      modelsRemoved.length > 0 ||
      priceChanges.length > 0 ||
      becameUnavailable.length > 0 ||
      becameAvailable.length > 0
    ) {
      groupDiffs.push({
        groupId: ng.id,
        providerId: ng.provider_id,
        groupName: ng.name,
        modelsAdded,
        modelsRemoved,
        priceChanges,
        becameUnavailable,
        becameAvailable,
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

  const hasChanges =
    groupsAdded.length > 0 ||
    groupsRemoved.length > 0 ||
    keysAdded.length > 0 ||
    keysRemoved.length > 0 ||
    groupDiffs.length > 0;

  const affectsPi =
    groupsAdded.length > 0 ||
    groupsRemoved.length > 0 ||
    totalModelsAdded > 0 ||
    totalModelsRemoved > 0 ||
    totalPriceChanges > 0 ||
    groupDiffs.some((gd) => gd.becameUnavailable.length > 0 || gd.becameAvailable.length > 0);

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
    totalUnavailable,
  };
}

/**
 * Formata um banner curto para o topo da UI (.nm-status-banner).
 * Ex.: "Gemini-Saldo: +3 modelos, 1 indisponível — o Pi vê as mudanças depois de reiniciar o Buzz"
 */
export function formatCatalogDiffBanner(diff: ModelCatalogDiff): string | null {
  if (!diff.hasChanges) return null;

  const segments: string[] = [];

  for (const g of diff.groupsAdded) {
    segments.push(
      g.modelCount > 0
        ? `+grupo ${g.name} (${g.modelCount} ${g.modelCount === 1 ? "modelo" : "modelos"})`
        : `+grupo ${g.name}`
    );
  }
  for (const g of diff.groupsRemoved) {
    segments.push(`-grupo ${g.name}`);
  }

  for (const gd of diff.groupDiffs) {
    const parts: string[] = [];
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

  const summary = segments.join(" · ");
  return diff.affectsPi ? `${summary} — ${PI_RESTART_NOTICE}` : summary;
}

// ── Builders Pi catalog.json (T176/T177) & Goose custom providers ─────────────
export function buildPiCatalogJson(
  snapshot: ModelCatalogSnapshot,
  opts: { sourceVersion?: string } = {}
): PiCatalogFile {
  const providers: PiCatalogProviderSpec[] = [];

  for (const group of snapshot.groups) {
    if (!group.models || group.models.length === 0) continue;

    const platform = normalizePlatformKey(group.platform, group.name);
    const isAnthropic = platform === "anthropic";
    const api: PiCatalogProviderSpec["api"] = isAnthropic
      ? "anthropic-messages"
      : "openai-completions";
    const baseUrl = isAnthropic
      ? group.endpoints.anthropic || GATEWAY_ANTHROPIC_BASE_URL
      : group.endpoints.openai || GATEWAY_OPENAI_BASE_URL;

    const models: PiCatalogModelSpec[] = group.models
      .filter((m) => m.available !== false)
      .map((m) => {
        const spec: PiCatalogModelSpec = {
          id: m.id,
          name: m.name || m.id,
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
        // Nunca inventar preço: só grava `cost` se houver preço real (source !== "none")
        if (
          m.price.source !== "none" &&
          m.price.input_per_mtok !== null &&
          m.price.output_per_mtok !== null
        ) {
          spec.cost = {
            input: m.price.input_per_mtok,
            output: m.price.output_per_mtok,
            ...(m.price.cache_read_per_mtok !== null ? { cacheRead: m.price.cache_read_per_mtok } : {}),
            ...(m.price.cache_write_per_mtok !== null ? { cacheWrite: m.price.cache_write_per_mtok } : {}),
          };
        }
        if (typeof m.tier === "string" && m.tier.trim()) {
          spec.tier = m.tier.trim();
        }
        return spec;
      });

    if (models.length === 0) continue;

    const displayName = group.name.toLowerCase().startsWith("nexusmind")
      ? group.name
      : `NexusMind ${group.name}`;

    providers.push({
      id: group.provider_id,
      name: displayName,
      api,
      baseUrl,
      models,
    });
  }

  return {
    version: 1,
    generatedAt: snapshot.generated_at,
    source: opts.sourceVersion || "nexusmind-buzz-plugin",
    providers,
  };
}

export function buildGooseProvidersPayload(
  snapshot: ModelCatalogSnapshot
): Record<string, GooseCustomProviderFile> {
  const out: Record<string, GooseCustomProviderFile> = {};

  for (const group of snapshot.groups) {
    if (!group.models || group.models.length === 0) continue;
    const pres = getPlatformPresentation(group.platform, group.name);
    const engine: "openai" | "anthropic" = pres.engine;
    const baseUrl =
      engine === "anthropic"
        ? group.endpoints.anthropic || GATEWAY_ANTHROPIC_BASE_URL
        : group.endpoints.openai || GATEWAY_OPENAI_BASE_URL;

    const models: GooseCustomProviderModelSpec[] = group.models
      .filter((m) => m.available !== false)
      .map((m) => {
        const spec: GooseCustomProviderModelSpec = { name: m.id };
        if (typeof m.context_window === "number" && Number.isFinite(m.context_window) && m.context_window > 0) {
          spec.context_limit = m.context_window;
        }
        if (
          m.price.source !== "none" &&
          m.price.input_per_mtok !== null &&
          m.price.output_per_mtok !== null
        ) {
          spec.input_token_cost = m.price.input_per_mtok / 1_000_000;
          spec.output_token_cost = m.price.output_per_mtok / 1_000_000;
        }
        return spec;
      });

    if (models.length === 0) continue;

    const displayName = group.name.toLowerCase().startsWith("nexusmind")
      ? group.name
      : `NexusMind ${group.name}`;

    out[`custom_${group.provider_id}`] = {
      name: `custom_${group.provider_id}`,
      engine,
      display_name: displayName,
      description: `Grupo ${group.name} (${pres.label}) via NexusMind Gateway`,
      api_key_env: pres.apiKeyEnv,
      base_url: baseUrl,
      models,
      supports_streaming: true,
      requires_auth: true,
    };
  }

  return out;
}

export function createDefaultTargetWriter(
  ctx: ModelCatalogContext,
  opts: { piAgentDir?: string; gooseConfigDir?: string } = {}
): CatalogTargetWriter {
  return async ({ piCatalog, gooseProviders }) => {
    if (!ctx?.host?.writeFile) {
      return { piWritten: false, gooseWritten: false, piPath: null, goosePaths: [] };
    }

    const piBase = opts.piAgentDir || "~/.pi/agent/packages/nexusmind";
    const piPath = `${piBase.replace(/\/+$/, "")}/catalog.json`;
    const gooseBase = opts.gooseConfigDir || "~/.config/goose/custom_providers";

    let piWritten = false;
    let gooseWritten = false;
    const goosePaths: string[] = [];

    try {
      await ctx.host.writeFile(piPath, `${JSON.stringify(piCatalog, null, 2)}\n`);
      piWritten = true;
    } catch (err: any) {
      return {
        piWritten: false,
        gooseWritten: false,
        piPath,
        goosePaths,
        error: err?.message ? String(err.message) : "Falha ao gravar catalog.json do Pi",
      };
    }

    try {
      for (const [providerFileKey, spec] of Object.entries(gooseProviders)) {
        const targetPath = `${gooseBase.replace(/\/+$/, "")}/${providerFileKey}.json`;
        await ctx.host.writeFile(targetPath, `${JSON.stringify(spec, null, 2)}\n`);
        goosePaths.push(targetPath);
      }
      gooseWritten = goosePaths.length > 0;
    } catch (err: any) {
      return {
        piWritten,
        gooseWritten: false,
        piPath,
        goosePaths,
        error: err?.message ? String(err.message) : "Falha ao gravar provedores Goose",
      };
    }

    return { piWritten, gooseWritten, piPath, goosePaths };
  };
}

// ── Storage Helpers ───────────────────────────────────────────────────────────
function getDefaultStorage(): KeyValueStorage | null {
  try {
    if (typeof localStorage !== "undefined" && localStorage) return localStorage;
  } catch {}
  return null;
}

function readStoredSnapshot(storage: KeyValueStorage | null): ModelCatalogSnapshot | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(MODEL_CATALOG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === "object" &&
      typeof parsed.hash === "string" &&
      Array.isArray(parsed.groups)
    ) {
      return parsed as ModelCatalogSnapshot;
    }
  } catch {}
  return null;
}

function writeStoredSnapshot(storage: KeyValueStorage | null, snapshot: ModelCatalogSnapshot): void {
  if (!storage) return;
  try {
    storage.setItem(MODEL_CATALOG_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {}
}

// ── Fallback (servidor antigo sem `user_get_model_catalog`) ───────────────────
async function fetchFallbackCatalog(
  ctx: ModelCatalogContext,
  mcpClient: NexusMindMcpClient,
  localKeysRaw: Record<string, string> | LocalKeyEntry[] | null | undefined,
  nowIso: string
): Promise<
  | { ok: true; snapshot: ModelCatalogSnapshot; discoveredSecrets: Record<string, string> }
  | { ok: false; error: string }
> {
  const [keysRes, groupsRes] = await Promise.all([
    mcpClient.listApiKeys({ page: 1, page_size: 100 }, { bypassCache: true }),
    mcpClient.listGroups({ bypassCache: true }),
  ]);

  const rawKeys: ApiKeyDto[] = Array.isArray(keysRes.data?.items) ? keysRes.data!.items : [];
  const rawGroups: GroupDto[] = Array.isArray(groupsRes.data) ? (groupsRes.data as GroupDto[]) : [];

  if (keysRes.status === "error" && groupsRes.status === "error" && rawKeys.length === 0 && rawGroups.length === 0) {
    return {
      ok: false,
      error: keysRes.error?.message || groupsRes.error?.message || "Falha ao carregar chaves e grupos no fallback",
    };
  }

  // Mescla grupos de `user_list_groups` com `keys[].group`
  const mergedGroups = new Map<number, GroupDto>();
  for (const g of rawGroups) {
    if (g && typeof g.id === "number") mergedGroups.set(g.id, g);
  }
  for (const k of rawKeys) {
    if (k?.group && typeof k.group.id === "number" && !mergedGroups.has(k.group.id)) {
      mergedGroups.set(k.group.id, k.group);
    } else if (typeof k?.group_id === "number" && !mergedGroups.has(k.group_id)) {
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
        monthly_limit_usd: null,
      });
    }
  }

  const localIdx = buildLocalKeyIndex(localKeysRaw);
  const usedIds = new Set<string>();
  const sortedGroups = Array.from(mergedGroups.values()).sort((a, b) => a.id - b.id);

  const catalogKeys: CatalogKeySummary[] = [];
  const catalogGroups: CatalogGroupEntry[] = [];
  const discoveredSecrets: Record<string, string> = {};

  for (const g of sortedGroups) {
    const platform = normalizePlatformKey(g.platform, g.name);
    const providerId = deriveProviderIdForGroup(g, usedIds);
    const rateMultiplier = toPositiveFiniteNumber(g.rate_multiplier, 1);

    const groupApiKeys = rawKeys.filter((k) => k && k.group_id === g.id);
    let resolvedSecret =
      localIdx.byProviderId.get(providerId) || localIdx.byGroupId.get(g.id) || "";

    const groupKeySummaries: CatalogKeySummary[] = groupApiKeys.map((k) => {
      const keyStatus = String(k.status || "active").toLowerCase();
      const apiSecret = keyStatus === "active" && typeof k.key === "string" && k.key.trim() ? k.key.trim() : "";
      const secretForKey =
        localIdx.byKeyId.get(k.id) ||
        apiSecret ||
        resolvedSecret;
      if (apiSecret && !discoveredSecrets[providerId]) {
        discoveredSecrets[providerId] = apiSecret;
      }
      if (!resolvedSecret && secretForKey) {
        resolvedSecret = secretForKey;
      }
      const summary: CatalogKeySummary = {
        id: k.id,
        name: String(k.name || `Chave #${k.id}`),
        status: String(k.status || "active").toLowerCase(),
        key_hint: maskKeyHint(k.key, (k as any).key_hint),
        group_id: g.id,
        expires_at: typeof (k as any).expires_at === "string" ? (k as any).expires_at : null,
        has_local_secret: Boolean(secretForKey),
      };
      catalogKeys.push(summary);
      return summary;
    });

    const hasActiveKey = groupKeySummaries.some((k) => k.status === "active");
    const hasKey = hasActiveKey || Boolean(resolvedSecret);
    const hasLocalSecret = Boolean(resolvedSecret);
    const needsKeyPaste = hasKey && !hasLocalSecret;
    const warning = needsKeyPaste ? MISSING_LOCAL_SECRET_WARNING : null;

    let models: CatalogModelEntry[] = [];
    if (hasLocalSecret && ctx?.host?.request) {
      try {
        const res = await ctx.host.request({
          url: `${GATEWAY_OPENAI_BASE_URL}/models`,
          method: "GET",
          headers: {
            Authorization: `Bearer ${resolvedSecret}`,
            Accept: "application/json",
            "User-Agent": "BuzzDesktop/2.3",
          },
          timeoutMs: 12000,
        });
        if (res.status >= 200 && res.status < 300 && res.body) {
          const parsed = JSON.parse(res.body);
          const list: any[] = Array.isArray(parsed?.data)
            ? parsed.data
            : Array.isArray(parsed)
            ? parsed
            : [];
          const seen = new Set<string>();
          for (const item of list) {
            const id = String(typeof item === "string" ? item : item?.id || "").trim();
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
                effective_multiplier: rateMultiplier,
              },
              context_window: toNullableFiniteNumber(item?.context_window ?? item?.context_length),
              max_output: toNullableFiniteNumber(item?.max_output ?? item?.max_completion_tokens),
              input: Array.isArray(item?.input) ? item.input : [],
              reasoning: typeof item?.reasoning === "boolean" ? item.reasoning : null,
              available: true,
            });
          }
          models.sort((a, b) => a.id.localeCompare(b.id));
        }
      } catch {
        // Mantém models vazio sem derrubar os demais grupos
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
        ...(platform === "gemini" ? { gemini: GATEWAY_GEMINI_NATIVE_BASE_URL } : {}),
      },
      accounts: null,
      models,
      keys: groupKeySummaries,
    });
  }

  const hash = computeCatalogHash({ keys: catalogKeys, groups: catalogGroups });
  const snapshot: ModelCatalogSnapshot = {
    generated_at: nowIso,
    synced_at: nowIso,
    hash,
    source: "fallback",
    keys: catalogKeys,
    groups: catalogGroups,
  };

  return { ok: true, snapshot, discoveredSecrets };
}

// ── Seletores públicos (consumidos por Overview, ModelsTab e demais telas) ───
export function groupsWithModels(
  snapshot?: ModelCatalogSnapshot | null
): CatalogGroupEntry[] {
  const snap = snapshot !== undefined ? snapshot : activeCatalogSnapshot;
  if (!snap || !Array.isArray(snap.groups)) return [];
  return snap.groups;
}

export function modelsByGroup(
  groupIdOrProviderId: number | string,
  snapshot?: ModelCatalogSnapshot | null
): CatalogModelEntry[] {
  const groups = groupsWithModels(snapshot);
  const group = groups.find((g) => {
    if (typeof groupIdOrProviderId === "number") return g.id === groupIdOrProviderId;
    const key = String(groupIdOrProviderId || "").trim().toLowerCase();
    return (
      g.provider_id.toLowerCase() === key ||
      g.name.toLowerCase() === key ||
      String(g.id) === key
    );
  });
  return group ? group.models : [];
}

export function priceOf(
  modelId: string,
  groupIdOrProviderId?: number | string | null,
  snapshot?: ModelCatalogSnapshot | null
): CatalogModelPrice | null {
  const needle = String(modelId || "").trim();
  if (!needle) return null;

  if (groupIdOrProviderId !== undefined && groupIdOrProviderId !== null && groupIdOrProviderId !== "") {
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

/**
 * Converte grupos do catálogo vivo em `AccountGroup[]` para integração com
 * telas existentes (como OverviewTab) sem perder compatibilidade.
 */
export function catalogGroupsToAccountGroups(
  groups: CatalogGroupEntry[],
  localKeys: Record<string, string> = {}
): AccountGroup[] {
  return (groups || []).map((g) => {
    const pres = getPlatformPresentation(g.platform, g.name);
    const activeKey = g.keys.find((k) => k.status === "active") || g.keys[0] || null;
    const localKeyVal = typeof localKeys[g.provider_id] === "string" ? localKeys[g.provider_id].trim() : "";
    const enabled = g.has_key;
    const disabledReason = !g.has_key
      ? "Sem chave ativa vinculada a este grupo"
      : g.warning || null;

    const displayName = g.name.toLowerCase().startsWith("nexusmind")
      ? g.name
      : `NexusMind ${g.name}`;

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
      activeKeyId: activeKey?.id ?? null,
      activeKeyName: activeKey?.name ?? null,
      defaultKey: localKeyVal,
      defaultModel: g.models[0]?.id || pres.defaultModel,
      defaultCtx: g.models[0]?.context_window || pres.defaultCtx,
      defaultOut: g.models[0]?.max_output || pres.defaultOut,
      engine: pres.engine,
      baseUrl: g.endpoints.openai || pres.baseUrl,
      nativeBaseUrl: g.endpoints.gemini || pres.nativeBaseUrl,
      piApi: pres.piApi,
      piBaseUrl:
        pres.piApi === "anthropic-messages"
          ? g.endpoints.anthropic || pres.piBaseUrl
          : g.endpoints.openai || pres.piBaseUrl,
      apiKeyEnv: pres.apiKeyEnv,
      isGenericPlatform: pres.isGeneric,
      isOfflineFallback: false,
      hasLocalSecret: Boolean(localKeyVal),
      missingSecretWarning: g.needs_key_paste ? (g.warning || `chave ${g.name} sem segredo neste computador`) : null,
    };
  });
}

// ── Serviço principal com Single-Flight e gatilhos automáticos ───────────────
export function createModelCatalogService(
  ctx: ModelCatalogContext,
  options: ModelCatalogServiceOptions = {}
) {
  const storage = options.storage !== undefined ? options.storage : getDefaultStorage();
  const staleMs = options.staleMs ?? CATALOG_STALE_MS;
  const pollIntervalMs = options.pollIntervalMs ?? CATALOG_POLL_INTERVAL_MS;
  const nowFn = options.now ?? (() => Date.now());
  const targetWriter =
    options.targetWriter ??
    createDefaultTargetWriter(ctx, {
      piAgentDir: options.piAgentDir,
      gooseConfigDir: options.gooseConfigDir,
    });

  const mcpClient =
    options.mcpClient ??
    createNexusMindMcpClient(ctx, {
      mcpUrl: options.mcpUrl,
      getToken: options.getToken ?? (() => null),
      storage,
      now: nowFn,
    });

  let currentSnapshot: ModelCatalogSnapshot | null = readStoredSnapshot(storage);
  if (currentSnapshot) {
    setActiveCatalogSnapshot(currentSnapshot);
  }

  let inFlightPromise: Promise<CatalogSyncResult> | null = null;
  let pollTimer: ReturnType<typeof setInterval> | null = null;
  const listeners = new Set<(result: CatalogSyncResult) => void>();

  const emit = (result: CatalogSyncResult) => {
    for (const fn of listeners) {
      try {
        fn(result);
      } catch {}
    }
  };

  const isStale = (): boolean => {
    if (!currentSnapshot?.synced_at) return true;
    const syncedMs = Date.parse(currentSnapshot.synced_at);
    if (!Number.isFinite(syncedMs)) return true;
    return nowFn() - syncedMs >= staleMs;
  };

  async function runSync(opts: { force?: boolean; reason?: CatalogSyncReason } = {}): Promise<CatalogSyncResult> {
    const force = Boolean(opts.force);
    const reason: CatalogSyncReason = opts.reason ?? (force ? "manual" : "open");

    // Na abertura, só consulta se o catálogo tiver mais de 5 min (ou não existir)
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
        writeResult: null,
      };
    }

    const nowIso = new Date(nowFn()).toISOString();
    const rawLocalKeys = options.getLocalKeys
      ? await Promise.resolve(options.getLocalKeys()).catch(() => ({}))
      : {};
    const localKeysRecord: Record<string, string> = Array.isArray(rawLocalKeys)
      ? Object.fromEntries(
          rawLocalKeys
            .filter((e) => e?.providerId && e?.secret)
            .map((e) => [String(e.providerId).trim(), String(e.secret).trim()])
        )
      : { ...(rawLocalKeys || {}) };

    const persistDiffIfNeeded = async (
      incomingSecrets: Record<string, string>
    ): Promise<Record<string, string>> => {
      const diff = diffNewLocalSecrets(localKeysRecord, incomingSecrets);
      if (Object.keys(diff).length === 0) return localKeysRecord;
      try {
        if (options.saveLocalKeys) {
          await options.saveLocalKeys(diff);
        } else if (ctx?.host?.spawn) {
          await persistLocalGroupSecrets(ctx, diff);
        }
        Object.assign(localKeysRecord, diff);
      } catch {
        // Falha ao persistir em disco não derruba o catálogo; mantém estado honesto
      }
      return localKeysRecord;
    };

    let keySyncWarning: string | null = null;
    const hydrateAccountSecretsForGroups = async (
      groups: readonly { id: number; provider_id: string; name?: string }[]
    ): Promise<boolean> => {
      if (!Array.isArray(groups) || groups.length === 0) return false;
      let anyHydrated = false;

      // T216b/T216c: caminho primário via MCP (revela toda chave ativa; cria automaticamente só em grupos ativos)
      if (options.syncGroupKeysViaMcp && typeof (mcpClient as any)?.listApiKeys === "function") {
        const targets = groups.map((g) => ({
          id: g.id,
          provider_id: g.provider_id,
          name: g.name || g.provider_id,
        }));
        const activeGroups = options.getActiveGroups
          ? await Promise.resolve(options.getActiveGroups()).catch(() => undefined)
          : undefined;
        const mcpSync = await syncAccountGroupKeysViaMcp({
          mcpClient,
          groups: targets,
          activeGroups,
          existingLocalKeys: localKeysRecord,
          saveLocalKeys: persistDiffIfNeeded,
          ctx,
        }).catch(() => null);
        if (mcpSync) {
          if (mcpSync.warning) {
            keySyncWarning = mcpSync.warning;
          }
          if (Object.keys(mcpSync.secrets).length > 0) {
            anyHydrated = true;
          }
        }
      }

      // T204: compatibilidade com fetchAccountKeys explícito (testes e fluxos legados)
      if (options.fetchAccountKeys) {
        const accountKeys = await options.fetchAccountKeys().catch(() => null);
        if (Array.isArray(accountKeys) && accountKeys.length > 0) {
          const incoming = extractActiveGroupSecrets(accountKeys, groups);
          const beforeCount = Object.keys(diffNewLocalSecrets(localKeysRecord, incoming)).length;
          if (beforeCount > 0) {
            await persistDiffIfNeeded(incoming);
            anyHydrated = true;
          }
        }
      }

      return anyHydrated;
    };

    const prevSnapshot = currentSnapshot;
    const ifNoneMatch = !force && prevSnapshot?.hash ? prevSnapshot.hash : undefined;

    let nextSnapshot: ModelCatalogSnapshot | null = null;
    let usedFallback = false;

    if (!options.forceFallback) {
      const mcpRes = await mcpClient.getModelCatalog(
        ifNoneMatch ? { if_none_match: ifNoneMatch } : {},
        { bypassCache: true }
      );

      if (mcpRes.status === "live" && mcpRes.data) {
        const raw = mcpRes.data;
        if (raw && typeof raw === "object" && raw.unchanged === true && prevSnapshot) {
          const hydrated = await hydrateAccountSecretsForGroups(prevSnapshot.groups);
          const updatedGroups = hydrated
            ? prevSnapshot.groups.map((g) => {
                const hasSec = g.has_local_secret || Boolean(localKeysRecord[g.provider_id]);
                const hasKey = g.has_key || hasSec;
                const needsPaste = hasKey && !hasSec;
                return {
                  ...g,
                  has_key: hasKey,
                  has_local_secret: hasSec,
                  needs_key_paste: needsPaste,
                  warning: needsPaste ? MISSING_LOCAL_SECRET_WARNING : null,
                };
              })
            : prevSnapshot.groups;
          const refreshed: ModelCatalogSnapshot = {
            ...prevSnapshot,
            groups: updatedGroups,
            synced_at: nowIso,
          };
          currentSnapshot = refreshed;
          setActiveCatalogSnapshot(refreshed);
          writeStoredSnapshot(storage, refreshed);
          let integrityRepaired = false;
          if (typeof options.verifyPackageIntegrity === "function") {
            try {
              const checkRes = await options.verifyPackageIntegrity(refreshed);
              integrityRepaired =
                checkRes === true ||
                Boolean(checkRes && typeof checkRes === "object" && checkRes.repaired);
            } catch {
              // falha silenciosa para não bloquear o sync
            }
          }
          const result: CatalogSyncResult = {
            status: "unchanged",
            reason,
            source: "mcp",
            unchanged: true,
            filesWritten: integrityRepaired,
            snapshot: refreshed,
            diff: createEmptyCatalogDiff(),
            banner: null,
            ...(keySyncWarning ? { keySyncWarning } : {}),
            writeResult: null,
          };
          emit(result);
          return result;
        }
        const preliminary = normalizeMcpCatalogPayload(raw, {
          localKeys: rawLocalKeys,
          nowIso,
          source: "mcp",
        });
        const hydrated = await hydrateAccountSecretsForGroups(preliminary.groups);
        if (hydrated) {
          const normalizedAfterHydrate = normalizeMcpCatalogPayload(raw, {
            localKeys: localKeysRecord,
            nowIso,
            source: "mcp",
          });
          nextSnapshot = {
            ...normalizedAfterHydrate,
            groups: normalizedAfterHydrate.groups.map((g) => {
              const hasSec = g.has_local_secret || Boolean(localKeysRecord[g.provider_id]);
              const hasKey = g.has_key || hasSec;
              const needsPaste = hasKey && !hasSec;
              return {
                ...g,
                has_key: hasKey,
                has_local_secret: hasSec,
                needs_key_paste: needsPaste,
                warning: needsPaste ? MISSING_LOCAL_SECRET_WARNING : null,
              };
            }),
          };
        } else {
          nextSnapshot = preliminary;
        }
      } else if (
        mcpRes.status === "error" &&
        isMcpToolNotFoundError(mcpRes.error?.http_status, mcpRes.error?.message)
      ) {
        usedFallback = true;
      } else {
        const result: CatalogSyncResult = {
          status: "error",
          reason,
          source: "none",
          unchanged: true,
          filesWritten: false,
          snapshot: prevSnapshot,
          diff: createEmptyCatalogDiff(),
          banner: null,
          writeResult: null,
          error: mcpRes.error?.message || "Falha ao sincronizar catálogo via MCP",
        };
        emit(result);
        return result;
      }
    } else {
      usedFallback = true;
    }

    if (usedFallback) {
      const fb = await fetchFallbackCatalog(ctx, mcpClient, rawLocalKeys, nowIso);
      if (!fb.ok) {
        const result: CatalogSyncResult = {
          status: "error",
          reason,
          source: "none",
          unchanged: true,
          filesWritten: false,
          snapshot: prevSnapshot,
          diff: createEmptyCatalogDiff(),
          banner: null,
          writeResult: null,
          error: fb.error,
        };
        emit(result);
        return result;
      }
      // T204: persiste segredos descobertos no fallback e tenta /keys da conta
      await persistDiffIfNeeded(fb.discoveredSecrets);
      const hydrated = await hydrateAccountSecretsForGroups(fb.snapshot.groups);
      if (hydrated || Object.keys(fb.discoveredSecrets).length > 0) {
        nextSnapshot = {
          ...fb.snapshot,
          groups: fb.snapshot.groups.map((g) => {
            const hasSec = g.has_local_secret || Boolean(localKeysRecord[g.provider_id]);
            const needsPaste = g.has_key && !hasSec;
            return {
              ...g,
              has_local_secret: hasSec,
              needs_key_paste: needsPaste,
              warning: needsPaste ? MISSING_LOCAL_SECRET_WARNING : null,
            };
          }),
        };
      } else {
        nextSnapshot = fb.snapshot;
      }
    }

    if (!nextSnapshot) {
      const result: CatalogSyncResult = {
        status: "error",
        reason,
        source: "none",
        unchanged: true,
        filesWritten: false,
        snapshot: prevSnapshot,
        diff: createEmptyCatalogDiff(),
        banner: null,
        writeResult: null,
        error: "Catálogo vazio ou inválido",
      };
      emit(result);
      return result;
    }

    // Hash igual → verifica integridade do pacote Pi e auth.json (T214) antes de pular escrita completa
    if (prevSnapshot && prevSnapshot.hash === nextSnapshot.hash) {
      const refreshed: ModelCatalogSnapshot = {
        ...prevSnapshot,
        synced_at: nowIso,
      };
      currentSnapshot = refreshed;
      setActiveCatalogSnapshot(refreshed);
      writeStoredSnapshot(storage, refreshed);
      let integrityRepaired = false;
      if (typeof options.verifyPackageIntegrity === "function") {
        try {
          const checkRes = await options.verifyPackageIntegrity(refreshed);
          integrityRepaired =
            checkRes === true ||
            Boolean(checkRes && typeof checkRes === "object" && checkRes.repaired);
        } catch {
          // falha silenciosa para não bloquear o sync
        }
      }
      const result: CatalogSyncResult = {
        status: "unchanged",
        reason,
        source: nextSnapshot.source,
        unchanged: true,
        filesWritten: integrityRepaired,
        snapshot: refreshed,
        diff: createEmptyCatalogDiff(),
        banner: null,
        ...(keySyncWarning ? { keySyncWarning } : {}),
        writeResult: null,
      };
      emit(result);
      return result;
    }

    const diff = computeCatalogDiff(prevSnapshot, nextSnapshot);
    const piCatalog = buildPiCatalogJson(nextSnapshot, {
      sourceVersion: options.sourceVersion,
    });
    const gooseProviders = buildGooseProvidersPayload(nextSnapshot);
    const writeResult = await targetWriter({
      snapshot: nextSnapshot,
      piCatalog,
      gooseProviders,
    });

    currentSnapshot = nextSnapshot;
    setActiveCatalogSnapshot(nextSnapshot);
    writeStoredSnapshot(storage, nextSnapshot);

    const banner = formatCatalogDiffBanner(diff);
    const result: CatalogSyncResult = {
      status: "updated",
      reason,
      source: nextSnapshot.source,
      unchanged: false,
      filesWritten: Boolean(writeResult?.piWritten || writeResult?.gooseWritten),
      snapshot: nextSnapshot,
      diff,
      banner,
      ...(keySyncWarning ? { keySyncWarning } : {}),
      writeResult,
      ...(writeResult?.error ? { error: writeResult.error } : {}),
    };
    emit(result);
    return result;
  }

  /**
   * Single-flight: garante no máximo 1 sincronização em voo por vez.
   */
  function sync(opts: { force?: boolean; reason?: CatalogSyncReason } = {}): Promise<CatalogSyncResult> {
    if (inFlightPromise) {
      return inFlightPromise;
    }
    inFlightPromise = runSync(opts).finally(() => {
      inFlightPromise = null;
    });
    return inFlightPromise;
  }

  function startAutoRefresh(): () => void {
    stopAutoRefresh();
    // Na abertura, dispara se mais velho que 5 min
    void sync({ force: false, reason: "open" });
    // A cada 10 min enquanto aberto, manda if_none_match
    pollTimer = setInterval(() => {
      void sync({ force: false, reason: "interval" });
    }, pollIntervalMs);
    return () => stopAutoRefresh();
  }

  function stopAutoRefresh(): void {
    if (pollTimer !== null) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function notifyKeyChanged(): Promise<CatalogSyncResult> {
    return sync({ force: true, reason: "key_change" });
  }

  function subscribe(listener: (result: CatalogSyncResult) => void): () => void {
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
    modelsByGroup: (id: number | string) => modelsByGroup(id, currentSnapshot),
    priceOf: (modelId: string, groupId?: number | string | null) =>
      priceOf(modelId, groupId, currentSnapshot),
  };
}

export type ModelCatalogService = ReturnType<typeof createModelCatalogService>;
