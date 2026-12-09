// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND UNIFIED CATALOG SERVICE (T177 + T190 v1.1)
// Fonte única de verdade para o catálogo de modelos por grupo (Pi 1.8.0 + Goose + Aba Modelos v5).
//
// Contrato v1.1 (`pi-package/README.md` + `gateway.go`):
//   - version: "1.1", generatedAt, source, providers: [{ id, name, api, baseUrl, authEnvVars, models }]
//   - Nenhuma credencial dentro de catalog.json (credenciais ficam apenas em auth.json 0600)
//   - Mapeamento Grupo -> API e baseUrl (gateway.go):
//       * Gemini-Saldo      -> google-generative-ai, <origin>/v1beta (gateway.go:324, 335-338)
//       * Antigravity-Saldo -> Gemini: google-generative-ai, <origin>/antigravity/v1beta (gateway.go:462, 473-475)
//                              Claude (override por modelo): anthropic-messages, <origin>/antigravity (gateway.go:445, 456)
//       * Saldo Claude      -> anthropic-messages, <origin> (gateway.go:200, 213)
//       * Saldo OpenAI      -> openai-responses, <origin>/v1 (gateway.go:200, 232-235)
//       * Grok              -> openai-completions, <origin>/v1 (gateway.go:200, 243)
//       * Roteador local    -> openai-completions, LOCAL_ROUTER_DEFAULT_BASE_URL
//   - Classificação explícita `type`: "chat" | "image" | "video" | "audio" | "embedding" | "classifier".
//     Pi durable.mjs e Goose recebem os MESMOS modelos `chat` por grupo.
//   - `thinkingLevelMap` apenas quando houver níveis reais de metadados (nunca por sufixos -low/-medium/-high no ID).
// ─────────────────────────────────────────────────────────────────────────────

import {
  type AccountGroup,
  type DynamicSyncProviderSpec,
  type PiApiKind,
  GATEWAY_ANTHROPIC_BASE_URL,
  GATEWAY_OPENAI_BASE_URL,
  PLATFORM_PRESENTATION_MAP,
  isUsableApiKeySecret,
  normalizePlatformKey,
} from "./account-groups";
import type { HostRequestOptions, HostRequestResponse } from "./nexusmind-api";
import { LOCAL_ROUTER_BASE_URL } from "./quality-bench";

export const CATALOG_SCHEMA_VERSION = "1.1" as const;

export const LOCAL_ROUTER_PROVIDER_ID = "nexusmind_router";
export const LOCAL_ROUTER_DEFAULT_BASE_URL = `${LOCAL_ROUTER_BASE_URL.replace(/\/+$/, "")}/v1`;

export type PiCatalogModelType = "chat" | "image" | "video" | "audio" | "embedding" | "classifier";

export type ThinkingLevelKey = "off" | "minimal" | "low" | "medium" | "high" | "xhigh" | "max";

const ALLOWED_MODEL_TYPES = new Set<PiCatalogModelType>([
  "chat",
  "image",
  "video",
  "audio",
  "embedding",
  "classifier",
]);

const STANDARD_THINKING_LEVELS: readonly ThinkingLevelKey[] = ["minimal", "low", "medium", "high"];
const OPT_IN_THINKING_LEVELS: readonly ThinkingLevelKey[] = ["xhigh", "max"];
const ALLOWED_THINKING_KEYS = new Set<string>(["off", "minimal", "low", "medium", "high", "xhigh", "max"]);

const VIDEO_MODEL_RE = /(?:^|[/_-])(veo|sora|kling|runway|video)(?:[/_.\d-]|$)/i;
const IMAGE_MODEL_RE = /(?:^|[/_-])(imagen|dall-?e|gpt-image|flux|stable-diffusion|midjourney|nano-banana|grok-imagine|image)(?:[/_.\d-]|$)/i;
const AUDIO_MODEL_RE = /(?:^|[/_-])(tts|whisper|transcribe|transcription|speech|audio|lyria|music|chirp|voice)(?:[/_.\d-]|$)/i;
const EMBEDDING_MODEL_RE = /(?:^|[/_-])(embed|embedding|embeddings|bge|e5)(?:[/_.\d-]|$)/i;
const CLASSIFIER_MODEL_RE = /(?:^|[/_-])(safety-guard|guard|moderation|moderator|classifier|shieldgemma|llama-guard)(?:[/_.\d-]|$)/i;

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
  type: PiCatalogModelType;
  api?: PiApiKind;
  baseUrl?: string;
  headers?: Record<string, string>;
  contextWindow?: number;
  maxTokens?: number;
  reasoning?: boolean;
  thinkingLevelMap?: Record<string, string | null>;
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
  authEnvVars: string[];
  headers?: Record<string, string>;
  models: PiCatalogModel[];
}

export interface PiCatalogV1 {
  version: "1.1";
  generatedAt: string;
  source: string;
  providers: PiCatalogProvider[];
}

export type PiCatalogV11 = PiCatalogV1;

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
  type?: string;
  object?: string;
  owned_by?: string;
  created?: number;
  created_at?: string;
  reasoning?: boolean;
  supportsReasoningEffort?: boolean;
  reasoningEffort?: string;
  reasoningEfforts?: string[];
  thinkingLevels?: string[];
  thinkingLevelMap?: Record<string, string | null>;
  context_window?: number;
  contextWindow?: number;
  max_tokens?: number;
  maxTokens?: number;
  api?: PiApiKind;
  baseUrl?: string;
  input?: Array<"text" | "image">;
  cost?: PiCatalogModelCost;
  tier?: string;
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
  authEnvVars: string[];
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
  catalog: PiCatalogV11;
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

/**
 * Classifica o tipo do modelo a partir do campo real `type` (quando presente) ou do ID real.
 * Prioridade: video antes de image (ex.: grok-imagine-video -> video; grok-imagine -> image).
 */
export function classifyModelType(raw: RawGatewayModelItem | string): PiCatalogModelType {
  const item: RawGatewayModelItem = typeof raw === "string" ? { id: raw } : raw;
  if (typeof item?.type === "string") {
    const normalized = item.type.trim().toLowerCase() as PiCatalogModelType;
    if (ALLOWED_MODEL_TYPES.has(normalized)) {
      return normalized;
    }
  }
  const id = String(item?.id || "").trim().toLowerCase();
  if (!id) return "chat";

  if (VIDEO_MODEL_RE.test(id)) return "video";
  if (IMAGE_MODEL_RE.test(id)) return "image";
  if (AUDIO_MODEL_RE.test(id)) return "audio";
  if (EMBEDDING_MODEL_RE.test(id)) return "embedding";
  if (CLASSIFIER_MODEL_RE.test(id)) return "classifier";
  return "chat";
}

export function isChatCatalogModel(model: Pick<PiCatalogModel, "type"> | null | undefined): boolean {
  if (!model) return false;
  return !model.type || model.type === "chat";
}

/**
 * Deriva `authEnvVars` ordenadas conforme `pi-package/README.md`:
 *   ["NEXUSMIND_<GRUPO>_API_KEY", "NEXUSMIND_API_KEY"]
 */
export function buildAuthEnvVars(
  groupName: string | null | undefined,
  providerId?: string | null
): string[] {
  const source = String(groupName || providerId || "").trim();
  const segment = source
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/^nexusmind[\s_-]*/i, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toUpperCase();

  if (!segment) {
    return ["NEXUSMIND_API_KEY"];
  }
  const groupVar = `NEXUSMIND_${segment}_API_KEY`;
  return groupVar === "NEXUSMIND_API_KEY" ? [groupVar] : [groupVar, "NEXUSMIND_API_KEY"];
}

/**
 * Mapeia grupo/plataforma -> { api, baseUrl } seguindo `pi-package/README.md` e `gateway.go`.
 */
export function resolvePiApiAndBaseUrl(
  platform: string | null | undefined,
  providerId?: string | null,
  gatewayOrigin: string = GATEWAY_ANTHROPIC_BASE_URL
): { api: PiApiKind; baseUrl: string } {
  const pid = String(providerId || "").trim().toLowerCase();
  let origin = String(gatewayOrigin || GATEWAY_ANTHROPIC_BASE_URL).replace(/\/+$/, "");
  if (origin.endsWith("/v1")) {
    origin = origin.slice(0, -3);
  }

  if (pid === LOCAL_ROUTER_PROVIDER_ID) {
    return { api: "openai-completions", baseUrl: LOCAL_ROUTER_DEFAULT_BASE_URL };
  }
  if (pid === "nexusmind_responses" || String(platform || "").trim().toLowerCase() === "responses") {
    return { api: "openai-responses", baseUrl: `${origin}/v1` };
  }
  const norm = normalizePlatformKey(platform, pid);
  if (norm === "gemini") {
    return { api: "google-generative-ai", baseUrl: `${origin}/v1beta` };
  }
  if (norm === "antigravity") {
    return { api: "google-generative-ai", baseUrl: `${origin}/antigravity/v1beta` };
  }
  if (norm === "anthropic") {
    return { api: "anthropic-messages", baseUrl: origin };
  }
  if (norm === "openai") {
    return { api: "openai-responses", baseUrl: `${origin}/v1` };
  }
  if (norm === "grok") {
    return { api: "openai-completions", baseUrl: `${origin}/v1` };
  }
  return { api: "openai-completions", baseUrl: `${origin}/v1` };
}

/**
 * Override por modelo para grupos mistos (Antigravity-Saldo):
 * modelos Claude dentro de Antigravity usam `anthropic-messages` em `<origin>/antigravity`
 * (gateway.go:445, 456: `r.Group("/antigravity/v1")` -> `POST /messages`).
 */
export function resolveModelApiOverride(
  modelId: string,
  platform: string | null | undefined,
  providerId?: string | null,
  gatewayOrigin: string = GATEWAY_ANTHROPIC_BASE_URL
): { api: PiApiKind; baseUrl: string } | null {
  const norm = normalizePlatformKey(platform, providerId);
  if (norm !== "antigravity") return null;

  let origin = String(gatewayOrigin || GATEWAY_ANTHROPIC_BASE_URL).replace(/\/+$/, "");
  if (origin.endsWith("/v1")) {
    origin = origin.slice(0, -3);
  }
  if (String(modelId || "").trim().toLowerCase().includes("claude")) {
    return { api: "anthropic-messages", baseUrl: `${origin}/antigravity` };
  }
  return null;
}

/**
 * Constrói `thinkingLevelMap` SOMENTE a partir de metadados reais (`thinkingLevelMap`, `reasoningEfforts`, `thinkingLevels`).
 * NUNCA infere níveis a partir de sufixos `-low`, `-medium`, `-high`, `-xhigh` no ID do modelo.
 */
export function buildThinkingLevelMapFromMetadata(
  item: RawGatewayModelItem
): Record<string, string | null> | undefined {
  if (item.thinkingLevelMap && typeof item.thinkingLevelMap === "object" && !Array.isArray(item.thinkingLevelMap)) {
    const out: Record<string, string | null> = {};
    for (const [k, v] of Object.entries(item.thinkingLevelMap)) {
      const key = String(k || "").trim().toLowerCase();
      if (!ALLOWED_THINKING_KEYS.has(key)) continue;
      if (v === null || typeof v === "string") {
        out[key] = v;
      }
    }
    return Object.keys(out).length > 0 ? out : undefined;
  }

  const rawLevels = Array.isArray(item.reasoningEfforts)
    ? item.reasoningEfforts
    : Array.isArray(item.thinkingLevels)
    ? item.thinkingLevels
    : null;
  if (!rawLevels || rawLevels.length === 0) {
    return undefined;
  }

  const supported = new Set(
    rawLevels
      .map((l) => String(l || "").trim().toLowerCase())
      .filter((l) => ALLOWED_THINKING_KEYS.has(l))
  );
  if (supported.size === 0) return undefined;

  const map: Record<string, string | null> = {};
  for (const lvl of STANDARD_THINKING_LEVELS) {
    map[lvl] = supported.has(lvl) ? lvl : null;
  }
  for (const lvl of OPT_IN_THINKING_LEVELS) {
    if (supported.has(lvl)) {
      map[lvl] = lvl;
    }
  }
  return Object.keys(map).length > 0 ? map : undefined;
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

function resolveDefaultLimits(platform?: string | null, providerId?: string | null): { ctx: number; out: number } {
  const key = normalizePlatformKey(platform, providerId);
  const pres = PLATFORM_PRESENTATION_MAP[key];
  if (pres) {
    return { ctx: pres.defaultCtx, out: pres.defaultOut };
  }
  return { ctx: 131072, out: 8192 };
}

export function buildRealPiCatalogModel(
  raw: RawGatewayModelItem | string,
  options?: {
    pricing?: ChannelModelPricingDto | null;
    rateMultiplier?: number;
    tier?: string;
    platform?: string | null;
    providerId?: string | null;
    gatewayOrigin?: string;
    defaultCtx?: number;
    defaultOut?: number;
    /**
     * Quando true (padrão para catalog.json v1.1), garante `contextWindow` e `maxTokens` > 0
     * para modelos `chat` (exigido por `pi-package/durable.mjs`), usando metadado real se houver
     * ou default do provedor/plataforma.
     */
    ensureChatLimits?: boolean;
  }
): PiCatalogModel | null {
  const item: RawGatewayModelItem = typeof raw === "string" ? { id: raw } : raw;
  const id = String(item?.id || "").trim();
  if (!id) return null;

  const displayName = String(item.display_name || item.name || id).trim() || id;
  const modelType = classifyModelType(item);
  const out: PiCatalogModel = {
    id,
    name: displayName,
    type: modelType,
  };

  // Override por modelo (ex.: Claude dentro de Antigravity-Saldo)
  if (item.api && item.baseUrl) {
    out.api = item.api;
    out.baseUrl = item.baseUrl;
  } else if (options?.platform || options?.providerId) {
    const override = resolveModelApiOverride(id, options.platform, options.providerId, options.gatewayOrigin);
    if (override) {
      out.api = override.api;
      out.baseUrl = override.baseUrl;
    }
  }

  const ctxVal = typeof item.contextWindow === "number" ? item.contextWindow : item.context_window;
  const maxVal = typeof item.maxTokens === "number" ? item.maxTokens : item.max_tokens;
  const ensureLimits = options?.ensureChatLimits !== false;

  if (typeof ctxVal === "number" && Number.isFinite(ctxVal) && ctxVal > 0) {
    out.contextWindow = Math.floor(ctxVal);
  } else if (modelType === "chat" && ensureLimits) {
    const fallback = resolveDefaultLimits(options?.platform, options?.providerId);
    const defCtx = typeof options?.defaultCtx === "number" && options.defaultCtx > 0 ? options.defaultCtx : fallback.ctx;
    out.contextWindow = Math.floor(defCtx);
  }

  if (typeof maxVal === "number" && Number.isFinite(maxVal) && maxVal > 0) {
    out.maxTokens = Math.floor(maxVal);
  } else if (modelType === "chat" && ensureLimits) {
    const fallback = resolveDefaultLimits(options?.platform, options?.providerId);
    const defOut = typeof options?.defaultOut === "number" && options.defaultOut > 0 ? options.defaultOut : fallback.out;
    out.maxTokens = Math.floor(defOut);
  }

  if (typeof item.reasoning === "boolean") {
    out.reasoning = item.reasoning;
  } else if (typeof item.supportsReasoningEffort === "boolean") {
    out.reasoning = item.supportsReasoningEffort;
  }

  // thinkingLevelMap SOMENTE de metadados reais (nunca de sufixo -low/-medium/-high no ID)
  const levelMap = buildThinkingLevelMapFromMetadata(item);
  if (levelMap) {
    out.thinkingLevelMap = levelMap;
    if (out.reasoning === undefined) out.reasoning = true;
  }

  if (Array.isArray(item.input)) {
    const validIn = item.input.filter((x): x is "text" | "image" => x === "text" || x === "image");
    if (validIn.length > 0) {
      out.input = Array.from(new Set(validIn));
    }
  }

  if (item.cost && typeof item.cost === "object") {
    const cleanCost: PiCatalogModelCost = {};
    for (const k of ["input", "output", "cacheRead", "cacheWrite"] as const) {
      const v = item.cost[k];
      if (typeof v === "number" && Number.isFinite(v) && v >= 0) {
        cleanCost[k] = roundUsd(v);
      }
    }
    if (Object.keys(cleanCost).length > 0) {
      out.cost = cleanCost;
    }
  } else if (options?.pricing && typeof options.pricing === "object") {
    const pricing = options.pricing;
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
    if (typeof pricing.image_input_price === "number" && Number.isFinite(pricing.image_input_price) && !out.input) {
      out.input = ["text", "image"];
    }
  }

  const effTier = options?.tier || item.tier;
  if (effTier && String(effTier).trim()) {
    out.tier = String(effTier).trim();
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
    authEnvVars: ["NEXUSMIND_ROUTER_API_KEY", "NEXUSMIND_API_KEY"],
    models: tiers.map((t) => ({
      id: t.id,
      name: t.underlyingModel ? `${t.id} (${t.underlyingModel})` : t.id,
      type: "chat",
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

export function buildPiCatalog(input: BuildPiCatalogInput): PiCatalogV11 {
  const providers: PiCatalogProvider[] = [];
  for (const g of input.groups) {
    if (!g.providerId || g.models.length === 0) continue;
    // Garante invariante de durable.mjs: provedor precisa ter ao menos 1 modelo `chat`
    const hasChatModel = g.models.some((m) => isChatCatalogModel(m));
    if (!hasChatModel) continue;

    providers.push({
      id: g.providerId,
      name: g.displayName || g.groupName || g.providerId,
      api: g.api,
      baseUrl: g.baseUrl,
      authEnvVars:
        Array.isArray(g.authEnvVars) && g.authEnvVars.length > 0
          ? [...g.authEnvVars]
          : buildAuthEnvVars(g.groupName, g.providerId),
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

/**
 * Constrói configurações de provedores do Goose mantendo paridade estrita com o Pi:
 * apenas modelos `chat` de cada grupo entram no Goose (os mesmos exibidos pelo Pi).
 */
export function buildGooseProviderConfigs(
  catalog: PiCatalogV11,
  specsById: Record<string, Partial<DynamicSyncProviderSpec>> = {}
): Record<string, GooseProviderConfig> {
  const out: Record<string, GooseProviderConfig> = {};
  for (const prov of catalog.providers || []) {
    if (!prov?.id || !Array.isArray(prov.models) || prov.models.length === 0) continue;
    const chatModels = prov.models.filter((m) => isChatCatalogModel(m));
    if (chatModels.length === 0) continue;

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
    const gooseBaseUrl =
      spec.base_url ||
      (prov.api === "google-generative-ai" ? GATEWAY_OPENAI_BASE_URL : prov.baseUrl);

    out[prov.id] = {
      name: prov.id,
      engine,
      display_name: spec.display_name || prov.name || prov.id,
      description: spec.description || `Provedor ${prov.name || prov.id} via NexusMind`,
      base_url: gooseBaseUrl,
      api_key_env: apiKeyEnv,
      models: chatModels.map((m) => {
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
      const authEnvVars = buildAuthEnvVars(grp.groupName, grp.id);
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
          authEnvVars,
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
          authEnvVars,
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
            authEnvVars,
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
            platform: grp.platformKey,
            providerId: grp.id,
            gatewayOrigin,
            defaultCtx: grp.defaultCtx,
            defaultOut: grp.defaultOut,
          });
          if (catalogModel) {
            groupModels.push(catalogModel);
          }

          const existingFlat = aggregatedFlat.get(mid);
          if (!existingFlat) {
            aggregatedFlat.set(mid, {
              ...rawItem,
              id: mid,
              type: catalogModel?.type || "chat",
              groups: [grp.id],
              primaryGroup: grp.id,
            });
          } else if (!existingFlat.groups.includes(grp.id)) {
            existingFlat.groups.push(grp.id);
          }
        }

        // Paridade Pi x Goose: modelsByProvider expõe os modelos `chat` do grupo
        modelsByProvider[grp.id] = groupModels.filter((m) => isChatCatalogModel(m)).map((m) => m.id);
        return {
          providerId: grp.id,
          groupId: grp.groupId,
          groupName: grp.groupName,
          displayName: grp.displayName,
          platform: grp.platformKey,
          api,
          baseUrl,
          authEnvVars,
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
          authEnvVars,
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
