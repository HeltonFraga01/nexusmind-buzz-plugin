// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND UNIFIED CATALOG SERVICE (T177)
// Fonte única de verdade para o catálogo de modelos por grupo (Pi 1.8.0 + Goose + Aba Modelos v5).
//
// Contrato fechado com T176 (`<pi>/packages/nexusmind/catalog.json`):
//   - version: 1, generatedAt, source, providers: [{ id, name, api, baseUrl, models }]
//   - Nenhuma credencial dentro de catalog.json (credenciais ficam apenas em auth.json 0600)
//   - APIs e baseUrls conferidos no @earendil-works/pi-ai 1.8.0:
//       * anthropic  -> api: "anthropic-messages",  baseUrl: "https://api.nexusmind.digital"
//       * responses  -> api: "openai-responses",    baseUrl: "https://api.nexusmind.digital/v1"
//       * demais     -> api: "openai-completions",  baseUrl: "https://api.nexusmind.digital/v1"
//       * router     -> api: "openai-completions",  baseUrl: LOCAL_ROUTER_DEFAULT_BASE_URL
//   - Metadados REAIS apenas: nunca inventar contextWindow, maxTokens, cost, input ou tier.
//     Se uma fonte real (GET /v1/models, /api/v1/channels/available, local_router.py) não trouxer
//     o campo, ele é OMITIDO.
// ─────────────────────────────────────────────────────────────────────────────

import {
  type AccountGroup,
  type DynamicSyncProviderSpec,
  type PiApiKind,
  GATEWAY_ANTHROPIC_BASE_URL,
  isUsableApiKeySecret,
  normalizePlatformKey,
} from "./account-groups";
import type { HostRequestOptions, HostRequestResponse } from "./nexusmind-api";
import { LOCAL_ROUTER_BASE_URL } from "./quality-bench";

export const CATALOG_SCHEMA_VERSION = 1 as const;

export const LOCAL_ROUTER_PROVIDER_ID = "nexusmind_router";
export const LOCAL_ROUTER_DEFAULT_BASE_URL = `${LOCAL_ROUTER_BASE_URL.replace(/\/+$/, "")}/v1`;

/**
 * Tiers virtuais oficiais definidos em scripts/local_router.py (VIRTUAL_TIER_SPECS, linhas 260-283).
 */
export const VIRTUAL_TIER_SPECS: ReadonlyArray<{
  id: string;
  tier: string;
  controlPlaneGroup: string;
  contextWindow: number;
  maxTokens: number;
}> = Object.freeze([
  { id: "tier/vip-iris", tier: "vip-iris", controlPlaneGroup: "group/vip-iris", contextWindow: 131072, maxTokens: 8192 },
  { id: "tier/diretoria", tier: "diretoria", controlPlaneGroup: "group/vip-leadership", contextWindow: 200000, maxTokens: 8192 },
  { id: "tier/frontier", tier: "frontier", controlPlaneGroup: "group/frontier", contextWindow: 1048576, maxTokens: 65536 },
  { id: "tier/reasoning", tier: "reasoning", controlPlaneGroup: "group/reasoning", contextWindow: 1048576, maxTokens: 65536 },
  { id: "tier/code", tier: "code", controlPlaneGroup: "group/code", contextWindow: 1048576, maxTokens: 65536 },
  { id: "tier/fast", tier: "fast", controlPlaneGroup: "group/fast", contextWindow: 1048576, maxTokens: 65536 },
]);

export interface PiCatalogModelCost {
  input?: number;
  output?: number;
  cacheRead?: number;
  cacheWrite?: number;
}

export interface PiCatalogModel {
  id: string;
  name: string;
  contextWindow?: number;
  maxTokens?: number;
  reasoning?: boolean;
  thinkingLevels?: string[];
  input?: Array<"text" | "image">;
  cost?: PiCatalogModelCost;
  tier?: string;
}

export interface PiCatalogProvider {
  id: string;
  name: string;
  api: PiApiKind;
  baseUrl: string;
  models: PiCatalogModel[];
}

export interface PiCatalogV1 {
  version: 1;
  generatedAt: string;
  source: string;
  providers: PiCatalogProvider[];
}

export interface CatalogWarning {
  code: "missing_local_secret" | "missing_group_key" | "fetch_error";
  providerId: string;
  groupName: string;
  message: string;
}

export interface RawGatewayModelItem {
  id: string;
  display_name?: string;
  name?: string;
  object?: string;
  owned_by?: string;
  created?: number;
  created_at?: string;
  supportsReasoningEffort?: boolean;
  reasoningEffort?: string;
  reasoningEfforts?: string[];
  context_window?: number;
  contextWindow?: number;
  max_tokens?: number;
  maxTokens?: number;
}

export interface ChannelModelPricingDto {
  billing_mode?: string;
  input_price?: number | null;
  output_price?: number | null;
  cache_write_price?: number | null;
  cache_read_price?: number | null;
  image_input_price?: number | null;
  image_output_price?: number | null;
}

export interface TierCatalogEntry {
  id: string;
  tier: string;
  controlPlaneGroup: string;
  underlyingModel: string | null;
  underlyingProvider: string | null;
  contextWindow: number;
  maxTokens: number;
}

export interface GroupCatalogEntry {
  providerId: string;
  groupId: number | null;
  groupName: string;
  displayName: string;
  platform: string;
  api: PiApiKind;
  baseUrl: string;
  rateMultiplier: number;
  status: "ok" | "missing_secret" | "missing_key" | "error";
  warning: CatalogWarning | null;
  error: string | null;
  models: PiCatalogModel[];
  rawModelIds: string[];
}

export interface GroupCatalogResult {
  generatedAt: string;
  groups: GroupCatalogEntry[];
  catalog: PiCatalogV1;
  warnings: CatalogWarning[];
  modelsByProvider: Record<string, string[]>;
  flatModels: Array<Record<string, any>>;
  tiers: TierCatalogEntry[];
}

export interface GooseModelEntry {
  name: string;
  context_limit?: number;
  max_tokens?: number;
}

export interface GooseProviderConfig {
  name: string;
  engine: "openai" | "anthropic";
  display_name: string;
  description: string;
  base_url: string;
  api_key_env: string;
  models: GooseModelEntry[];
}

export function resolvePiApiAndBaseUrl(
  platform: string | null | undefined,
  providerId?: string | null,
  gatewayOrigin: string = GATEWAY_ANTHROPIC_BASE_URL
): { api: PiApiKind; baseUrl: string } {
  const pid = String(providerId || "").trim().toLowerCase();
  const origin = String(gatewayOrigin || GATEWAY_ANTHROPIC_BASE_URL).replace(/\/+$/, "");

  if (pid === LOCAL_ROUTER_PROVIDER_ID) {
    return { api: "openai-completions", baseUrl: LOCAL_ROUTER_DEFAULT_BASE_URL };
  }
  if (pid === "nexusmind_responses" || String(platform || "").trim().toLowerCase() === "responses") {
    return { api: "openai-responses", baseUrl: `${origin}/v1` };
  }
  const norm = normalizePlatformKey(platform, pid);
  if (norm === "anthropic") {
    return { api: "anthropic-messages", baseUrl: origin };
  }
  return { api: "openai-completions", baseUrl: `${origin}/v1` };
}

function roundUsd(value: number): number {
  return Number(value.toFixed(6));
}

function normalizePricePerMillion(raw: number | null | undefined, rateMultiplier: number): number | undefined {
  if (typeof raw !== "number" || !Number.isFinite(raw) || raw < 0) return undefined;
  const mult = typeof rateMultiplier === "number" && Number.isFinite(rateMultiplier) && rateMultiplier > 0 ? rateMultiplier : 1;
  const perMillion = raw > 0 && raw < 0.01 ? raw * 1_000_000 : raw;
  return roundUsd(perMillion * mult);
}

export function buildRealPiCatalogModel(
  raw: RawGatewayModelItem | string,
  options?: {
    pricing?: ChannelModelPricingDto | null;
    rateMultiplier?: number;
    tier?: string;
  }
): PiCatalogModel | null {
  const item: RawGatewayModelItem = typeof raw === "string" ? { id: raw } : raw;
  const id = String(item?.id || "").trim();
  if (!id) return null;

  const displayName = String(item.display_name || item.name || id).trim() || id;
  const out: PiCatalogModel = {
    id,
    name: displayName,
  };

  const ctxVal = typeof item.contextWindow === "number" ? item.contextWindow : item.context_window;
  if (typeof ctxVal === "number" && Number.isFinite(ctxVal) && ctxVal > 0) {
    out.contextWindow = Math.floor(ctxVal);
  }
  const maxVal = typeof item.maxTokens === "number" ? item.maxTokens : item.max_tokens;
  if (typeof maxVal === "number" && Number.isFinite(maxVal) && maxVal > 0) {
    out.maxTokens = Math.floor(maxVal);
  }

  if (typeof item.supportsReasoningEffort === "boolean") {
    out.reasoning = item.supportsReasoningEffort;
  }
  if (Array.isArray(item.reasoningEfforts) && item.reasoningEfforts.length > 0) {
    const levels = item.reasoningEfforts.map((l) => String(l || "").trim()).filter(Boolean);
    if (levels.length > 0) {
      out.thinkingLevels = levels;
      if (out.reasoning === undefined) out.reasoning = true;
    }
  }

  const pricing = options?.pricing;
  if (pricing && typeof pricing === "object") {
    const mult = options?.rateMultiplier ?? 1;
    const cost: PiCatalogModelCost = {};
    const inp = normalizePricePerMillion(pricing.input_price, mult);
    const outp = normalizePricePerMillion(pricing.output_price, mult);
    const cr = normalizePricePerMillion(pricing.cache_read_price, mult);
    const cw = normalizePricePerMillion(pricing.cache_write_price, mult);
    if (inp !== undefined) cost.input = inp;
    if (outp !== undefined) cost.output = outp;
    if (cr !== undefined) cost.cacheRead = cr;
    if (cw !== undefined) cost.cacheWrite = cw;
    if (Object.keys(cost).length > 0) {
      out.cost = cost;
    }
    if (typeof pricing.image_input_price === "number" && Number.isFinite(pricing.image_input_price)) {
      out.input = ["text", "image"];
    }
  }

  if (options?.tier && String(options.tier).trim()) {
    out.tier = String(options.tier).trim();
  }

  return out;
}

export function buildVirtualTierEntries(
  controlPlane?: Record<string, any> | null,
  routingPolicy?: Record<string, any> | null
): TierCatalogEntry[] {
  const manualLadders: Record<string, any[]> =
    routingPolicy && typeof routingPolicy.manualTierLadders === "object" && routingPolicy.manualTierLadders
      ? routingPolicy.manualTierLadders
      : {};
  const cpGroups: Record<string, any[]> =
    controlPlane && typeof controlPlane.tierFallbackGroups === "object" && controlPlane.tierFallbackGroups
      ? controlPlane.tierFallbackGroups
      : {};

  return VIRTUAL_TIER_SPECS.map((spec) => {
    const manualList = Array.isArray(manualLadders[spec.controlPlaneGroup])
      ? manualLadders[spec.controlPlaneGroup]
      : null;
    const cpList = Array.isArray(cpGroups[spec.controlPlaneGroup])
      ? cpGroups[spec.controlPlaneGroup]
      : null;
    const activeLadder = manualList && manualList.length > 0 ? manualList : cpList || [];
    const top = activeLadder.find((e) => e && typeof e.model === "string" && e.model.trim());
    return {
      id: spec.id,
      tier: spec.tier,
      controlPlaneGroup: spec.controlPlaneGroup,
      underlyingModel: top ? String(top.model).trim() : null,
      underlyingProvider: top && top.provider ? String(top.provider).trim() : null,
      contextWindow: spec.contextWindow,
      maxTokens: spec.maxTokens,
    };
  });
}

export function buildRouterCatalogProvider(
  tiers: TierCatalogEntry[],
  routerBaseUrl: string = LOCAL_ROUTER_DEFAULT_BASE_URL
): PiCatalogProvider {
  return {
    id: LOCAL_ROUTER_PROVIDER_ID,
    name: "NexusMind Local Router",
    api: "openai-completions",
    baseUrl: routerBaseUrl,
    models: tiers.map((t) => ({
      id: t.id,
      name: t.underlyingModel ? `${t.id} (${t.underlyingModel})` : t.id,
      contextWindow: t.contextWindow,
      maxTokens: t.maxTokens,
      tier: t.tier,
    })),
  };
}

export interface BuildPiCatalogInput {
  groups: GroupCatalogEntry[];
  tiers?: TierCatalogEntry[];
  includeRouter?: boolean;
  routerBaseUrl?: string;
  sourceVersion?: string;
  generatedAt?: string;
}

export function buildPiCatalog(input: BuildPiCatalogInput): PiCatalogV1 {
  const providers: PiCatalogProvider[] = [];
  for (const g of input.groups) {
    if (!g.providerId || g.models.length === 0) continue;
    providers.push({
      id: g.providerId,
      name: g.displayName || g.groupName || g.providerId,
      api: g.api,
      baseUrl: g.baseUrl,
      models: g.models.map((m) => ({ ...m })),
    });
  }

  if (input.includeRouter && Array.isArray(input.tiers) && input.tiers.length > 0) {
    providers.push(buildRouterCatalogProvider(input.tiers, input.routerBaseUrl));
  }

  return {
    version: CATALOG_SCHEMA_VERSION,
    generatedAt: input.generatedAt || new Date().toISOString(),
    source: `nexusmind-buzz-plugin@${input.sourceVersion || "dev"}`,
    providers,
  };
}

export function buildGooseProviderConfigs(
  catalog: PiCatalogV1,
  specsById: Record<string, Partial<DynamicSyncProviderSpec>> = {}
): Record<string, GooseProviderConfig> {
  const out: Record<string, GooseProviderConfig> = {};
  for (const prov of catalog.providers || []) {
    if (!prov?.id || !Array.isArray(prov.models) || prov.models.length === 0) continue;
    const spec = specsById[prov.id] || {};
    const engine: "openai" | "anthropic" =
      spec.engine === "anthropic" || prov.api === "anthropic-messages" ? "anthropic" : "openai";
    const apiKeyEnv =
      spec.api_key_env ||
      (prov.id === LOCAL_ROUTER_PROVIDER_ID
        ? "OPENAI_API_KEY"
        : engine === "anthropic"
        ? "ANTHROPIC_API_KEY"
        : "OPENAI_API_KEY");

    out[prov.id] = {
      name: prov.id,
      engine,
      display_name: spec.display_name || prov.name || prov.id,
      description: spec.description || `Provedor ${prov.name || prov.id} via NexusMind`,
      base_url: spec.base_url || prov.baseUrl,
      api_key_env: apiKeyEnv,
      models: prov.models.map((m) => {
        const entry: GooseModelEntry = { name: m.id };
        if (typeof m.contextWindow === "number" && m.contextWindow > 0) {
          entry.context_limit = m.contextWindow;
        }
        if (typeof m.maxTokens === "number" && m.maxTokens > 0) {
          entry.max_tokens = m.maxTokens;
        }
        return entry;
      }),
    };
  }
  return out;
}

export interface GetGroupCatalogOptions {
  groups: AccountGroup[];
  localKeys?: Record<string, string>;
  gatewayOrigin?: string;
  gatewayOpenAiBaseUrl?: string;
  pricingByModel?: Record<string, ChannelModelPricingDto>;
  controlPlane?: Record<string, any> | null;
  routingPolicy?: Record<string, any> | null;
  disabledModels?: string[];
  includeRouter?: boolean;
  sourceVersion?: string;
  timeoutMs?: number;
  now?: () => Date;
}

export async function getGroupCatalog(
  ctx: { host?: { request?: (opts: HostRequestOptions) => Promise<HostRequestResponse> } },
  options: GetGroupCatalogOptions
): Promise<GroupCatalogResult> {
  const generatedAt = (options.now ? options.now() : new Date()).toISOString();
  const gatewayOrigin = String(options.gatewayOrigin || GATEWAY_ANTHROPIC_BASE_URL).replace(/\/+$/, "");
  const modelsEndpoint = `${String(options.gatewayOpenAiBaseUrl || `${gatewayOrigin}/v1`).replace(/\/+$/, "")}/models`;
  const localKeys = options.localKeys || {};
  const pricingByModel = options.pricingByModel || {};
  const disabledSet = new Set((options.disabledModels || []).map((id) => String(id || "").trim()));
  const timeoutMs = options.timeoutMs ?? 14000;

  const warnings: CatalogWarning[] = [];
  const modelsByProvider: Record<string, string[]> = {};
  const aggregatedFlat = new Map<string, Record<string, any>>();

  const entries = await Promise.all(
    (options.groups || []).map(async (grp): Promise<GroupCatalogEntry> => {
      const { api, baseUrl } = resolvePiApiAndBaseUrl(grp.platformKey, grp.id, gatewayOrigin);
      const candidateKey =
        (isUsableApiKeySecret(grp.defaultKey) ? grp.defaultKey.trim() : "") ||
        (isUsableApiKeySecret(localKeys[grp.id]) ? localKeys[grp.id].trim() : "");

      if (!candidateKey) {
        const isMissingSecret = Boolean(grp.hasActiveKey);
        const warning: CatalogWarning = isMissingSecret
          ? {
              code: "missing_local_secret",
              providerId: grp.id,
              groupName: grp.groupName,
              message: `chave ${grp.groupName} sem segredo neste computador`,
            }
          : {
              code: "missing_group_key",
              providerId: grp.id,
              groupName: grp.groupName,
              message: `grupo ${grp.groupName} sem chave`,
            };
        warnings.push(warning);
        modelsByProvider[grp.id] = [];
        return {
          providerId: grp.id,
          groupId: grp.groupId,
          groupName: grp.groupName,
          displayName: grp.displayName,
          platform: grp.platformKey,
          api,
          baseUrl,
          rateMultiplier: grp.rateMultiplier,
          status: isMissingSecret ? "missing_secret" : "missing_key",
          warning,
          error: null,
          models: [],
          rawModelIds: [],
        };
      }

      if (typeof ctx?.host?.request !== "function") {
        const warning: CatalogWarning = {
          code: "fetch_error",
          providerId: grp.id,
          groupName: grp.groupName,
          message: `host.request indisponível ao consultar ${grp.groupName}`,
        };
        warnings.push(warning);
        modelsByProvider[grp.id] = [];
        return {
          providerId: grp.id,
          groupId: grp.groupId,
          groupName: grp.groupName,
          displayName: grp.displayName,
          platform: grp.platformKey,
          api,
          baseUrl,
          rateMultiplier: grp.rateMultiplier,
          status: "error",
          warning,
          error: warning.message,
          models: [],
          rawModelIds: [],
        };
      }

      try {
        const res = await ctx.host.request({
          url: modelsEndpoint,
          method: "GET",
          headers: {
            Authorization: `Bearer ${candidateKey}`,
            Accept: "application/json",
            "User-Agent": "BuzzDesktop/NexusMindCatalog",
          },
          timeoutMs,
        });

        if (res.status < 200 || res.status >= 300) {
          const warning: CatalogWarning = {
            code: "fetch_error",
            providerId: grp.id,
            groupName: grp.groupName,
            message: `falha HTTP ${res.status} ao consultar modelos de ${grp.groupName}`,
          };
          warnings.push(warning);
          modelsByProvider[grp.id] = [];
          return {
            providerId: grp.id,
            groupId: grp.groupId,
            groupName: grp.groupName,
            displayName: grp.displayName,
            platform: grp.platformKey,
            api,
            baseUrl,
            rateMultiplier: grp.rateMultiplier,
            status: "error",
            warning,
            error: warning.message,
            models: [],
            rawModelIds: [],
          };
        }

        const parsed = res.body ? JSON.parse(res.body) : {};
        const rawList: RawGatewayModelItem[] = Array.isArray(parsed?.data) ? parsed.data : [];
        const seen = new Set<string>();
        const groupModels: PiCatalogModel[] = [];
        const rawIds: string[] = [];

        for (const rawItem of rawList) {
          const mid = String(rawItem?.id || "").trim();
          if (!mid || seen.has(mid)) continue;
          seen.add(mid);
          rawIds.push(mid);
          if (disabledSet.has(mid)) continue;

          const pricing = pricingByModel[mid] || pricingByModel[mid.toLowerCase()] || null;
          const catalogModel = buildRealPiCatalogModel(rawItem, {
            pricing,
            rateMultiplier: grp.rateMultiplier,
          });
          if (catalogModel) {
            groupModels.push(catalogModel);
          }

          const existingFlat = aggregatedFlat.get(mid);
          if (!existingFlat) {
            aggregatedFlat.set(mid, {
              ...rawItem,
              id: mid,
              groups: [grp.id],
              primaryGroup: grp.id,
            });
          } else if (!existingFlat.groups.includes(grp.id)) {
            existingFlat.groups.push(grp.id);
          }
        }

        modelsByProvider[grp.id] = groupModels.map((m) => m.id);
        return {
          providerId: grp.id,
          groupId: grp.groupId,
          groupName: grp.groupName,
          displayName: grp.displayName,
          platform: grp.platformKey,
          api,
          baseUrl,
          rateMultiplier: grp.rateMultiplier,
          status: "ok",
          warning: null,
          error: null,
          models: groupModels,
          rawModelIds: rawIds,
        };
      } catch (err: any) {
        const errMsg = err?.message ? String(err.message) : "erro de rede";
        const warning: CatalogWarning = {
          code: "fetch_error",
          providerId: grp.id,
          groupName: grp.groupName,
          message: `erro ao consultar ${grp.groupName}: ${errMsg}`,
        };
        warnings.push(warning);
        modelsByProvider[grp.id] = [];
        return {
          providerId: grp.id,
          groupId: grp.groupId,
          groupName: grp.groupName,
          displayName: grp.displayName,
          platform: grp.platformKey,
          api,
          baseUrl,
          rateMultiplier: grp.rateMultiplier,
          status: "error",
          warning,
          error: errMsg,
          models: [],
          rawModelIds: [],
        };
      }
    })
  );

  const tiers = buildVirtualTierEntries(options.controlPlane, options.routingPolicy);
  const catalog = buildPiCatalog({
    groups: entries,
    tiers,
    includeRouter: options.includeRouter !== false,
    sourceVersion: options.sourceVersion,
    generatedAt,
  });

  const flatModels = Array.from(aggregatedFlat.values()).sort((a, b) =>
    String(a.id || "").localeCompare(String(b.id || ""))
  );

  return {
    generatedAt,
    groups: entries,
    catalog,
    warnings,
    modelsByProvider,
    flatModels,
    tiers,
  };
}
