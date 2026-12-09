// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND DYNAMIC ACCOUNT GROUPS SERVICE (T158 + T177)
// Constrói dinamicamente a lista de grupos da conta a partir da API do Sub2API:
//   - GET /api/v1/groups/available  (routes/user.go:151)
//   - GET /api/v1/groups/rates      (routes/user.go:152)
//   - GET /api/v1/keys              (routes/user.go:142)
//   - MCP user_list_api_keys -> group (grupos das chaves do usuário, sem grupos públicos)
// Contrato honesto ResourceState<AccountGroup[]> (live | stale | error | empty, fetched_at).
// Apresentação por platform usando exclusivamente tokens do host Buzz (--accent-*), ZERO hex.
// ─────────────────────────────────────────────────────────────────────────────

import {
  type ApiKeyDto,
  type GroupDto,
  type HostRequestOptions,
  type HostRequestResponse,
  type KeyValueStorage,
  type ResourceState,
  NEXUSMIND_API_BASE_URL,
  createNexusMindApiClient,
} from "./nexusmind-api";
import {
  createNexusMindMcpClient,
  shouldUseMcp,
} from "./nexusmind-mcp";
import type { CanonicalGroupDef } from "./smart-router";

export type PlatformLogoKey = "openai" | "claude" | "gemini" | "grok" | "generic";

export type PiApiKind =
  | "openai-completions"
  | "openai-responses"
  | "anthropic-messages"
  | "google-generative-ai";

export interface PlatformPresentation {
  platformKey: string;
  label: string;
  logoKey: PlatformLogoKey;
  accentToken: string;
  accentSoftToken: string;
  accentBorderToken: string;
  engine: "openai" | "anthropic";
  baseUrl: string;
  nativeBaseUrl?: string;
  piApi: PiApiKind;
  piBaseUrl: string;
  apiKeyEnv: string;
  defaultModel: string;
  defaultCtx: number;
  defaultOut: number;
  isGeneric: boolean;
}

export interface AccountGroup extends CanonicalGroupDef {
  groupId: number | null;
  description: string;
  platformLabel: string;
  logoKey: PlatformLogoKey;
  accentToken: string;
  accentSoftToken: string;
  accentBorderToken: string;
  rateMultiplier: number;
  subscriptionType: string;
  isExclusive: boolean;
  status: string;
  hasActiveKey: boolean;
  hasLocalSecret: boolean;
  missingSecretWarning: string | null;
  enabled: boolean;
  disabledReason: string | null;
  activeKeyId: number | null;
  activeKeyName: string | null;
  engine: "openai" | "anthropic";
  baseUrl: string;
  nativeBaseUrl?: string;
  piApi: PiApiKind;
  piBaseUrl: string;
  apiKeyEnv: string;
  isGenericPlatform: boolean;
  isOfflineFallback: boolean;
}

export interface DynamicSyncProviderSpec {
  id: string;
  groupName: string;
  platform: string;
  engine: "openai" | "anthropic";
  api_key_env: string;
  base_url: string;
  native_base_url?: string;
  display_name: string;
  description: string;
  default_ctx: number;
  default_out: number;
  default_model: string;
  pi_api: PiApiKind;
  pi_baseUrl: string;
  rate_multiplier: number;
  enabled: boolean;
  has_active_key?: boolean;
  has_local_secret?: boolean;
  missing_secret_warning?: string | null;
}

export function isUsableApiKeySecret(raw: unknown): boolean {
  if (typeof raw !== "string") return false;
  const s = raw.trim();
  if (s.length < 8) return false;
  if (s.includes("***") || s.includes("...") || s.includes("••")) return false;
  return true;
}

function resolveGatewayOrigin(): string {
  try {
    const u = new URL(NEXUSMIND_API_BASE_URL);
    const host = u.hostname.startsWith("api.") ? u.hostname : `api.${u.hostname}`;
    return `${u.protocol}//${host}`;
  } catch {
    return `${"https:"}//${"api.nexusmind.digital"}`;
  }
}

export const GATEWAY_ANTHROPIC_BASE_URL = resolveGatewayOrigin();
export const GATEWAY_OPENAI_BASE_URL = `${GATEWAY_ANTHROPIC_BASE_URL}/v1`;
export const GATEWAY_GEMINI_NATIVE_BASE_URL = `${GATEWAY_ANTHROPIC_BASE_URL}/v1beta`;
export const GATEWAY_ANTIGRAVITY_BASE_URL = `${GATEWAY_ANTHROPIC_BASE_URL}/antigravity`;
export const GATEWAY_ANTIGRAVITY_GEMINI_BASE_URL = `${GATEWAY_ANTHROPIC_BASE_URL}/antigravity/v1beta`;

function envVarFor(prefix: string): string {
  return `${prefix}_API_KEY`;
}

// Mapa de apresentação por platform — 100% tokens do host Buzz (--accent-*), ZERO cores hex.
// APIs e baseUrls validados contra Pi 1.8.0 + contrato v1.1 (pi-package/README.md + gateway.go).
export const PLATFORM_PRESENTATION_MAP: Readonly<Record<string, PlatformPresentation>> = Object.freeze({
  openai: {
    platformKey: "openai",
    label: "OpenAI",
    logoKey: "openai",
    accentToken: "var(--accent-9)",
    accentSoftToken: "var(--accent-3)",
    accentBorderToken: "var(--accent-7)",
    engine: "openai",
    baseUrl: GATEWAY_OPENAI_BASE_URL,
    piApi: "openai-responses",
    piBaseUrl: GATEWAY_OPENAI_BASE_URL,
    apiKeyEnv: envVarFor("OPENAI"),
    defaultModel: "gpt-6.1-terra",
    defaultCtx: 131072,
    defaultOut: 8192,
    isGeneric: false,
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
    defaultCtx: 200000,
    defaultOut: 8192,
    isGeneric: false,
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
    piApi: "google-generative-ai",
    piBaseUrl: GATEWAY_GEMINI_NATIVE_BASE_URL,
    apiKeyEnv: envVarFor("GEMINI"),
    defaultModel: "gemini-2.5-flash",
    defaultCtx: 1048576,
    defaultOut: 65536,
    isGeneric: false,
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
    nativeBaseUrl: GATEWAY_ANTIGRAVITY_GEMINI_BASE_URL,
    piApi: "google-generative-ai",
    piBaseUrl: GATEWAY_ANTIGRAVITY_GEMINI_BASE_URL,
    apiKeyEnv: envVarFor("ANTIGRAVITY"),
    defaultModel: "gemini-2.5-flash",
    defaultCtx: 1048576,
    defaultOut: 65536,
    isGeneric: false,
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
    piApi: "openai-completions",
    piBaseUrl: GATEWAY_OPENAI_BASE_URL,
    apiKeyEnv: envVarFor("GROK"),
    defaultModel: "grok-4.5",
    defaultCtx: 131072,
    defaultOut: 8192,
    isGeneric: false,
  },
});

const CANONICAL_PLATFORM_PROVIDER_IDS: Readonly<Record<string, string>> = Object.freeze({
  openai: "nexusmind_openai",
  anthropic: "nexusmind_anthropic",
  gemini: "nexusmind_gemini",
  antigravity: "nexusmind_antigravity",
  grok: "nexusmind_grok",
});

export function normalizePlatformKey(rawPlatform: string | null | undefined, groupName?: string | null): string {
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

export function slugifyGroupSegment(input: string): string {
  return String(input || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40) || "group";
}

export function getPlatformPresentation(rawPlatform: string | null | undefined, groupName?: string | null): PlatformPresentation {
  const key = normalizePlatformKey(rawPlatform, groupName);
  const known = PLATFORM_PRESENTATION_MAP[key];
  if (known) return known;

  const cleanLabel = key === "custom"
    ? (String(groupName || "").trim() || "Grupo")
    : key.charAt(0).toUpperCase() + key.slice(1);
  const envSlug = slugifyGroupSegment(key === "custom" ? (groupName || "custom") : key).toUpperCase();

  return {
    platformKey: key,
    label: cleanLabel,
    logoKey: "generic",
    accentToken: "var(--accent-9)",
    accentSoftToken: "var(--accent-3)",
    accentBorderToken: "var(--accent-7)",
    engine: "openai",
    baseUrl: GATEWAY_OPENAI_BASE_URL,
    piApi: "openai-completions",
    piBaseUrl: GATEWAY_OPENAI_BASE_URL,
    apiKeyEnv: envVarFor(`NEXUSMIND_${envSlug}`),
    defaultModel: "",
    defaultCtx: 131072,
    defaultOut: 8192,
    isGeneric: true,
  };
}

export function deriveProviderIdForGroup(
  group: Pick<GroupDto, "id" | "name" | "platform">,
  usedIds: Set<string>
): string {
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

export function formatRateMultiplier(rate: number | null | undefined): string {
  if (typeof rate !== "number" || !Number.isFinite(rate) || rate <= 0) return "1x";
  const rounded = Number(rate.toFixed(2));
  return `${rounded}x`;
}

export interface BuildAccountGroupsInput {
  groups: GroupDto[];
  keys?: ApiKeyDto[];
  rates?: Record<string, number> | null;
  localKeys?: Record<string, string>;
  /**
   * T177: quando true (e há chaves do usuário), restringe aos grupos das chaves do usuário
   * (`user_list_api_keys -> group`), evitando grupos públicos sem chave (`Gratuito`, `testeOmni`, `OpenCode`).
   */
  onlyKeyedGroups?: boolean;
}

export function buildAccountGroupsFromApi(input: BuildAccountGroupsInput): AccountGroup[] {
  const keysList = Array.isArray(input.keys) ? input.keys : [];
  const ratesMap = input.rates && typeof input.rates === "object" ? input.rates : {};
  const localKeys = input.localKeys && typeof input.localKeys === "object" ? input.localKeys : {};

  // Indexa chaves ativas por group_id
  const activeKeyByGroupId = new Map<number, ApiKeyDto>();
  for (const k of keysList) {
    if (!k || typeof k.group_id !== "number") continue;
    const isKeyActive = String(k.status || "active").toLowerCase() === "active";
    if (!isKeyActive) continue;
    if (!activeKeyByGroupId.has(k.group_id)) {
      activeKeyByGroupId.set(k.group_id, k);
    }
  }

  const restrictToKeyed = Boolean(input.onlyKeyedGroups) && activeKeyByGroupId.size > 0;

  // Mescla /groups/available com grupos embutidos em /keys[].group (evita perder grupos exclusivos já com chave)
  const mergedGroupById = new Map<number, GroupDto>();
  for (const g of Array.isArray(input.groups) ? input.groups : []) {
    if (g && typeof g.id === "number") {
      if (restrictToKeyed && !activeKeyByGroupId.has(g.id)) continue;
      mergedGroupById.set(g.id, g);
    }
  }
  for (const k of keysList) {
    if (k?.group && typeof k.group.id === "number") {
      if (restrictToKeyed && !activeKeyByGroupId.has(k.group.id)) continue;
      if (!mergedGroupById.has(k.group.id)) {
        mergedGroupById.set(k.group.id, k.group);
      }
    }
  }

  // Ordenação determinística: plataformas conhecidas primeiro (OpenAI, Anthropic, Antigravity, Grok, Gemini), depois por nome
  const platformRank: Record<string, number> = {
    openai: 1,
    anthropic: 2,
    antigravity: 3,
    grok: 4,
    gemini: 5,
  };
  const sortedGroups = Array.from(mergedGroupById.values()).sort((a, b) => {
    const pa = platformRank[normalizePlatformKey(a.platform, a.name)] ?? 99;
    const pb = platformRank[normalizePlatformKey(b.platform, b.name)] ?? 99;
    if (pa !== pb) return pa - pb;
    return String(a.name || "").localeCompare(String(b.name || ""));
  });

  const usedIds = new Set<string>();
  const out: AccountGroup[] = [];

  for (const g of sortedGroups) {
    const providerId = deriveProviderIdForGroup(g, usedIds);
    const presentation = getPlatformPresentation(g.platform, g.name);
    const activeKey = activeKeyByGroupId.get(g.id) || null;
    const localKeyVal = typeof localKeys[providerId] === "string" ? localKeys[providerId].trim() : "";
    const apiKeyVal = typeof activeKey?.key === "string" ? activeKey.key.trim() : "";
    const effectiveKey = isUsableApiKeySecret(apiKeyVal)
      ? apiKeyVal
      : isUsableApiKeySecret(localKeyVal)
      ? localKeyVal
      : "";
    const hasLocalSecret = Boolean(effectiveKey);
    const hasActiveKey = Boolean(activeKey || hasLocalSecret);

    const cleanName = String(g.name || presentation.label).trim() || presentation.label;
    const missingSecretWarning =
      hasActiveKey && !hasLocalSecret
        ? `chave ${cleanName} sem segredo neste computador`
        : null;

    const groupStatus = String(g.status || "active").toLowerCase();
    const isGroupActive = groupStatus === "active";
    const enabled = isGroupActive && hasActiveKey;

    let disabledReason: string | null = null;
    if (!isGroupActive) {
      disabledReason = `Grupo inativo na conta (${groupStatus})`;
    } else if (!hasActiveKey) {
      disabledReason = "Sem chave ativa vinculada a este grupo";
    } else if (missingSecretWarning) {
      disabledReason = missingSecretWarning;
    }

    const overrideRate = ratesMap[String(g.id)];
    const rateMultiplier =
      typeof overrideRate === "number" && Number.isFinite(overrideRate) && overrideRate > 0
        ? overrideRate
        : typeof g.rate_multiplier === "number" && Number.isFinite(g.rate_multiplier) && g.rate_multiplier > 0
        ? g.rate_multiplier
        : 1;

    const displayName = cleanName.toLowerCase().startsWith("nexusmind")
      ? cleanName
      : `NexusMind ${cleanName}`;

    out.push({
      id: providerId,
      groupId: g.id,
      platformKey: presentation.platformKey,
      platformLabel: presentation.label,
      groupName: cleanName,
      displayName,
      description:
        String(g.description || "").trim() ||
        `Grupo ${cleanName} (${presentation.label}) via NexusMind Gateway`,
      logoKey: presentation.logoKey,
      accentToken: presentation.accentToken,
      accentSoftToken: presentation.accentSoftToken,
      accentBorderToken: presentation.accentBorderToken,
      rateMultiplier,
      subscriptionType: String(g.subscription_type || "standard"),
      isExclusive: Boolean(g.is_exclusive),
      status: groupStatus,
      hasActiveKey,
      hasLocalSecret,
      missingSecretWarning,
      enabled,
      disabledReason,
      activeKeyId: activeKey?.id ?? null,
      activeKeyName: activeKey?.name ?? null,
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
      isOfflineFallback: false,
    });
  }

  return out;
}

/**
 * Fallback mínimo EXCLUSIVO para modo offline (sem conexão com /groups/available e sem cache).
 * Sempre marcado com isOfflineFallback = true para a UI exibir o selo "sem conexão".
 */
export function getOfflineFallbackGroups(localKeys: Record<string, string> = {}): AccountGroup[] {
  const seeds: Array<{ id: string; platform: string; name: string }> = [
    { id: "nexusmind_openai", platform: "openai", name: "Saldo OpenAI" },
    { id: "nexusmind_anthropic", platform: "anthropic", name: "Saldo Claude" },
    { id: "nexusmind_antigravity", platform: "antigravity", name: "Antigravity-Saldo" },
    { id: "nexusmind_grok", platform: "grok", name: "Grok" },
    { id: "nexusmind_gemini", platform: "gemini", name: "Gemini-Saldo" },
  ];

  return seeds.map((seed) => {
    const pres = getPlatformPresentation(seed.platform, seed.name);
    const localKey = typeof localKeys[seed.id] === "string" ? localKeys[seed.id].trim() : "";
    const hasKey = isUsableApiKeySecret(localKey);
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
      hasLocalSecret: hasKey,
      missingSecretWarning: hasKey ? null : `chave ${seed.name} sem segredo neste computador`,
      enabled: hasKey,
      disabledReason: hasKey ? null : "Sem conexão e sem chave local em auth.json",
      activeKeyId: null,
      activeKeyName: null,
      defaultKey: hasKey ? localKey : "",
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
      isOfflineFallback: true,
    };
  });
}

export function accountGroupsToMap(groups: AccountGroup[]): Record<string, AccountGroup> {
  const map: Record<string, AccountGroup> = {};
  for (const g of groups) {
    if (g?.id) map[g.id] = g;
  }
  return map;
}

export interface LoadAccountGroupsOptions {
  baseUrl?: string;
  mcpUrl?: string;
  preferMcp?: boolean;
  getToken: () => string | null | Promise<string | null>;
  storage?: KeyValueStorage | null;
  localKeys?: Record<string, string>;
  timeoutMs?: number;
  now?: () => Date;
  onlyKeyedGroups?: boolean;
}

export async function loadAccountGroups(
  ctx: { host?: { request?: (opts: HostRequestOptions) => Promise<HostRequestResponse> } },
  options: LoadAccountGroupsOptions
): Promise<ResourceState<AccountGroup[]>> {
  const resolvedToken = await options.getToken();
  const useMcp = shouldUseMcp(resolvedToken, options.preferMcp);

  let groupsRes: ResourceState<GroupDto[]>;
  let keysRes: ResourceState<{ items: ApiKeyDto[] }>;
  let ratesRes: ResourceState<Record<string, number>> | null = null;

  if (useMcp) {
    // T166/T177: com token MCP, consulta user_list_api_keys (fonte dos grupos do usuário)
    // e user_list_groups apenas para enriquecer descrição/rate_multiplier — nunca exibe grupos públicos sem chave.
    const mcpClient = createNexusMindMcpClient(ctx, {
      mcpUrl: options.mcpUrl,
      getToken: () => resolvedToken,
      storage: options.storage,
      timeoutMs: options.timeoutMs,
      now: options.now ? () => options.now!().getTime() : undefined,
    });
    const [gRes, kRes] = await Promise.all([
      mcpClient.listGroups(),
      mcpClient.listApiKeys({ page: 1, page_size: 100 }),
    ]);
    groupsRes = gRes as ResourceState<GroupDto[]>;
    keysRes = kRes as ResourceState<{ items: ApiKeyDto[] }>;
  } else {
    const client = createNexusMindApiClient(ctx, {
      baseUrl: options.baseUrl,
      getToken: () => resolvedToken,
      storage: options.storage,
      timeoutMs: options.timeoutMs,
      now: options.now,
    });
    const [gRes, kRes, rRes] = await Promise.all([
      client.listAvailableGroups(),
      client.listApiKeys({ page: 1, page_size: 100 }),
      client.getUserGroupRates(),
    ]);
    groupsRes = gRes;
    keysRes = kRes;
    ratesRes = rRes;
  }

  const rawGroups = Array.isArray(groupsRes.data) ? groupsRes.data : [];
  const rawKeys = Array.isArray(keysRes.data?.items) ? keysRes.data.items : [];
  const rawRates = ratesRes?.data && typeof ratesRes.data === "object" ? ratesRes.data : null;

  // Se /groups/available (ou mcp:user_list_groups) e /keys falharam sem cache, devolve erro honesto
  const bothFailed =
    (groupsRes.status === "error" || groupsRes.status === "empty") &&
    rawGroups.length === 0 &&
    rawKeys.length === 0;

  if (bothFailed) {
    return {
      status: groupsRes.status === "error" ? "error" : "empty",
      data: null,
      fetched_at: groupsRes.fetched_at || keysRes.fetched_at || null,
      source: groupsRes.source,
      route: useMcp ? "mcp:user_list_api_keys" : "/groups/available",
      error: groupsRes.error || keysRes.error,
    };
  }

  // T177: quando há chaves do usuário, mostra/sincroniza apenas os grupos das chaves do usuário
  // (nunca grupos públicos como Gratuito/testeOmni/OpenCode sem chave).
  const onlyKeyedGroups = options.onlyKeyedGroups !== undefined ? options.onlyKeyedGroups : rawKeys.length > 0;

  const built = buildAccountGroupsFromApi({
    groups: rawGroups,
    keys: rawKeys,
    rates: rawRates,
    localKeys: options.localKeys,
    onlyKeyedGroups,
  });

  const isAnyStale = groupsRes.status === "stale" || keysRes.status === "stale";
  const status: ResourceState<AccountGroup[]>["status"] =
    built.length === 0 ? "empty" : isAnyStale ? "stale" : "live";

  return {
    status,
    data: built,
    fetched_at: groupsRes.fetched_at || keysRes.fetched_at || (options.now ? options.now() : new Date()).toISOString(),
    source: groupsRes.source !== "none" ? groupsRes.source : keysRes.source,
    route: useMcp ? "mcp:user_list_api_keys" : "/groups/available",
    ...(groupsRes.error || keysRes.error ? { error: groupsRes.error || keysRes.error } : {}),
  };
}

/**
 * Monta especificações dinâmicas de provedores para sincronização Goose + Pi.
 * Inclui qualquer grupo ativo da conta (incluindo Gemini-Saldo e plataformas futuras).
 */
export function buildDynamicSyncProviders(groups: AccountGroup[]): Record<string, DynamicSyncProviderSpec> {
  const out: Record<string, DynamicSyncProviderSpec> = {};
  for (const g of groups) {
    if (!g?.id) continue;
    out[g.id] = {
      id: g.id,
      groupName: g.groupName,
      platform: g.platformKey,
      engine: g.engine,
      api_key_env: g.apiKeyEnv,
      base_url: g.baseUrl,
      ...(g.nativeBaseUrl ? { native_base_url: g.nativeBaseUrl } : {}),
      display_name: g.displayName,
      description: g.description,
      default_ctx: g.defaultCtx,
      default_out: g.defaultOut,
      default_model: g.defaultModel,
      pi_api: g.piApi,
      pi_baseUrl: g.piBaseUrl,
      rate_multiplier: g.rateMultiplier,
      enabled: g.enabled,
      has_active_key: g.hasActiveKey,
      has_local_secret: g.hasLocalSecret,
      missing_secret_warning: g.missingSecretWarning,
    };
  }
  return out;
}
