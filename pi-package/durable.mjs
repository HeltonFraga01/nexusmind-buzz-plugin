import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createProvider, envApiKeyAuth } from "@earendil-works/pi-ai";
import { anthropicMessagesApi } from "@earendil-works/pi-ai/api/anthropic-messages.lazy";
import { googleGenerativeAIApi } from "@earendil-works/pi-ai/api/google-generative-ai.lazy";
import { openAICompletionsApi } from "@earendil-works/pi-ai/api/openai-completions.lazy";
import { openAIResponsesApi } from "@earendil-works/pi-ai/api/openai-responses.lazy";

const PACKAGE_DIR = dirname(fileURLToPath(import.meta.url));
const CATALOG_FILENAME = "catalog.json";

const API_FACTORIES = {
  "anthropic-messages": anthropicMessagesApi,
  "google-generative-ai": googleGenerativeAIApi,
  "openai-completions": openAICompletionsApi,
  "openai-responses": openAIResponsesApi,
};

const DEFAULT_COMPAT_BY_API = {
  "openai-completions": {
    supportsStore: false,
    supportsDeveloperRole: false,
    supportsUsageInStreaming: true,
  },
  "openai-responses": {
    supportsLongCacheRetention: false,
  },
  "anthropic-messages": {
    supportsMessageThreads: false,
  },
  "google-generative-ai": {},
};

const SUPPORTED_VERSIONS = new Set([1, 1.1, "1", "1.1"]);
const ALLOWED_MODEL_TYPES = new Set(["chat", "image", "video", "audio", "embedding", "classifier"]);
const STANDARD_THINKING_LEVELS = ["minimal", "low", "medium", "high"];
const OPT_IN_THINKING_LEVELS = ["xhigh", "max"];
const ALLOWED_THINKING_KEYS = new Set(["off", "minimal", "low", "medium", "high", "xhigh", "max"]);
const ALLOWED_INPUT_MODALITIES = new Set(["text", "image"]);

// T211 — Atribuição direta por agente no header session_id do gateway Sub2API
// Paridade 1:1 com scripts/local_router.py (SESSION_ID_PREFIX / sanitize_agent_slug)
export const SESSION_ID_PREFIX = "buzz-agent:";
export const MAX_SESSION_ID_LENGTH = 255;
export const MAX_AGENT_SLUG_LENGTH = 64;
export const AGENT_SLUG_ENV_VARS = Object.freeze([
  "BUZZ_AGENT_SLUG",
  "BUZZ_AGENT_ID",
  "BUZZ_AGENT",
  "NEXUSMIND_AGENT_SLUG",
  "NEXUSMIND_AGENT",
  "ORGFY_AGENT",
]);

export function sanitizeAgentSlug(raw, maxLen = MAX_AGENT_SLUG_LENGTH) {
  if (raw === null || raw === undefined) return "";
  let s = String(raw).trim().toLowerCase();
  if (!s) return "";
  if (s.startsWith(SESSION_ID_PREFIX)) {
    s = s.slice(SESSION_ID_PREFIX.length);
  }
  let cleaned = "";
  for (let i = 0; i < s.length; i += 1) {
    const code = s.charCodeAt(i);
    if (code >= 0x20 && code !== 0x7f) {
      cleaned += s[i];
    }
  }
  s = cleaned
    .replace(/[ /:]/g, "-")
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^[-._]+|[-._]+$/g, "");
  if (maxLen > 0 && s.length > maxLen) {
    s = s.slice(0, maxLen).replace(/[-._]+$/g, "");
  }
  return s;
}

export function resolveAgentSlugFromEnv(env = process.env) {
  if (!env || typeof env !== "object") return "";
  for (const name of AGENT_SLUG_ENV_VARS) {
    const slug = sanitizeAgentSlug(env[name]);
    if (slug) return slug;
  }
  return "";
}

export function buildAgentSessionId(rawSlug) {
  const slug = sanitizeAgentSlug(rawSlug);
  if (!slug) return "";
  return `${SESSION_ID_PREFIX}${slug}`.slice(0, MAX_SESSION_ID_LENGTH);
}

function mergeAttributionHeaders(baseHeaders, agentSessionId) {
  if (!agentSessionId) {
    return baseHeaders;
  }
  const merged = baseHeaders ? { ...baseHeaders } : {};
  for (const existingKey of Object.keys(merged)) {
    if (existingKey.toLowerCase() === "session_id") {
      const existingVal = String(merged[existingKey] ?? "").trim();
      if (existingVal.toLowerCase().startsWith(SESSION_ID_PREFIX)) {
        return merged;
      }
      delete merged[existingKey];
    }
  }
  merged.session_id = agentSessionId;
  return merged;
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isPositiveFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function isNonNegativeFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function buildEnvVarsForProvider(providerId) {
  const groupSegment = providerId
    .replace(/^nexusmind[_-]?/i, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toUpperCase();

  if (!groupSegment) {
    return ["NEXUSMIND_API_KEY"];
  }
  const groupVar = `NEXUSMIND_${groupSegment}_API_KEY`;
  return groupVar === "NEXUSMIND_API_KEY" ? [groupVar] : [groupVar, "NEXUSMIND_API_KEY"];
}

function parseAuthEnvVars(rawAuthEnvVars, providerId) {
  if (rawAuthEnvVars === undefined) {
    return buildEnvVarsForProvider(providerId);
  }
  if (!Array.isArray(rawAuthEnvVars)) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}": "authEnvVars" must be an array of non-empty strings`
    );
  }
  const envVars = rawAuthEnvVars
    .filter((v) => isNonEmptyString(v))
    .map((v) => v.trim());
  if (envVars.length !== rawAuthEnvVars.length || envVars.length === 0) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}": "authEnvVars" must be a non-empty array of non-empty strings`
    );
  }
  return Array.from(new Set(envVars));
}

function parseHeaders(rawHeaders, contextLabel) {
  if (rawHeaders === undefined) {
    return undefined;
  }
  if (!isPlainObject(rawHeaders)) {
    throw new Error(`Invalid NexusMind catalog ${contextLabel}: "headers" must be an object`);
  }
  const headers = {};
  for (const [key, val] of Object.entries(rawHeaders)) {
    if (!isNonEmptyString(key) || typeof val !== "string") {
      throw new Error(
        `Invalid NexusMind catalog ${contextLabel}: "headers.${key}" must be a string`
      );
    }
    headers[key.trim()] = val;
  }
  return Object.keys(headers).length > 0 ? headers : undefined;
}

function buildAuthLabel(providerName) {
  const trimmed = providerName.trim();
  const base = /^nexusmind\b/i.test(trimmed) ? trimmed : `NexusMind ${trimmed}`;
  return /api key$/i.test(base) ? base : `${base} API key`;
}

function buildThinkingLevelMap(rawModel, reasoning) {
  if (!reasoning) return undefined;

  if (isPlainObject(rawModel.thinkingLevelMap)) {
    const out = {};
    for (const [key, val] of Object.entries(rawModel.thinkingLevelMap)) {
      if (!ALLOWED_THINKING_KEYS.has(key)) continue;
      if (val === null || typeof val === "string") {
        out[key] = val;
      }
    }
    return Object.keys(out).length > 0 ? out : undefined;
  }

  if (!Array.isArray(rawModel.thinkingLevels)) {
    return undefined;
  }

  const supported = new Set(
    rawModel.thinkingLevels
      .filter((lvl) => typeof lvl === "string")
      .map((lvl) => lvl.trim().toLowerCase())
      .filter((lvl) => ALLOWED_THINKING_KEYS.has(lvl))
  );

  const map = {};
  for (const lvl of STANDARD_THINKING_LEVELS) {
    if (!supported.has(lvl)) {
      map[lvl] = null;
    }
  }
  for (const lvl of OPT_IN_THINKING_LEVELS) {
    if (supported.has(lvl)) {
      map[lvl] = lvl;
    }
  }
  return Object.keys(map).length > 0 ? map : undefined;
}

function parseInputModalities(rawInput, providerId, modelId) {
  if (rawInput === undefined) {
    return ["text"];
  }
  if (!Array.isArray(rawInput)) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}" (model "${modelId}"): "input" must be an array`
    );
  }
  const filtered = rawInput.filter((item) => typeof item === "string" && ALLOWED_INPUT_MODALITIES.has(item));
  if (filtered.length === 0) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}" (model "${modelId}"): "input" must include at least "text" or "image"`
    );
  }
  return Array.from(new Set(filtered));
}

function parseCost(rawCost, providerId, modelId) {
  if (rawCost === undefined) {
    return { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
  }
  if (!isPlainObject(rawCost)) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}" (model "${modelId}"): "cost" must be an object`
    );
  }
  const fields = ["input", "output", "cacheRead", "cacheWrite"];
  const cost = {};
  for (const field of fields) {
    const val = rawCost[field];
    if (!isNonNegativeFiniteNumber(val)) {
      throw new Error(
        `Invalid NexusMind catalog provider "${providerId}" (model "${modelId}"): "cost.${field}" must be a non-negative number`
      );
    }
    cost[field] = val;
  }
  return cost;
}

function parseModelType(rawType, providerId, modelId) {
  if (rawType === undefined) {
    return "chat";
  }
  if (!isNonEmptyString(rawType)) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}" (model "${modelId}"): "type" must be a non-empty string`
    );
  }
  const normalized = rawType.trim().toLowerCase();
  if (!ALLOWED_MODEL_TYPES.has(normalized)) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}" (model "${modelId}"): unsupported type "${normalized}"`
    );
  }
  return normalized;
}

function resolveModelApi(rawApi, providerApi, providerId, modelId) {
  if (rawApi === undefined) {
    return providerApi;
  }
  if (!isNonEmptyString(rawApi)) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}" (model "${modelId}"): "api" must be a non-empty string`
    );
  }
  const api = rawApi.trim();
  if (!API_FACTORIES[api]) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}" (model "${modelId}"): unsupported api "${api}" (expected one of ${Object.keys(API_FACTORIES).join(", ")})`
    );
  }
  return api;
}

function buildModel(rawModel, providerId, providerApi, providerBaseUrl, index, agentSessionId) {
  if (!isPlainObject(rawModel)) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}": model at index ${index} must be an object`
    );
  }
  if (!isNonEmptyString(rawModel.id)) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}": model at index ${index} is missing required field "id"`
    );
  }
  const modelId = rawModel.id.trim();

  const modelType = parseModelType(rawModel.type, providerId, modelId);
  if (modelType !== "chat") {
    return null;
  }

  if (!isNonEmptyString(rawModel.name)) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}" (model "${modelId}"): missing required field "name"`
    );
  }
  if (!isPositiveFiniteNumber(rawModel.contextWindow)) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}" (model "${modelId}"): missing or invalid required field "contextWindow"`
    );
  }
  if (!isPositiveFiniteNumber(rawModel.maxTokens)) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}" (model "${modelId}"): missing or invalid required field "maxTokens"`
    );
  }

  const api = resolveModelApi(rawModel.api, providerApi, providerId, modelId);
  const baseUrl = isNonEmptyString(rawModel.baseUrl) ? rawModel.baseUrl.trim() : providerBaseUrl;
  const reasoning = typeof rawModel.reasoning === "boolean" ? rawModel.reasoning : false;
  const input = parseInputModalities(rawModel.input, providerId, modelId);
  const cost = parseCost(rawModel.cost, providerId, modelId);
  const thinkingLevelMap = buildThinkingLevelMap(rawModel, reasoning);
  const parsedHeaders = parseHeaders(rawModel.headers, `provider "${providerId}" (model "${modelId}")`);
  const headers = mergeAttributionHeaders(parsedHeaders, agentSessionId);

  const defaultCompat = DEFAULT_COMPAT_BY_API[api] ?? {};
  const compat = isPlainObject(rawModel.compat)
    ? { ...defaultCompat, ...rawModel.compat }
    : { ...defaultCompat };

  const model = {
    id: modelId,
    name: rawModel.name.trim(),
    api,
    provider: providerId,
    baseUrl,
    reasoning,
    input,
    cost,
    contextWindow: rawModel.contextWindow,
    maxTokens: rawModel.maxTokens,
    compat,
  };

  if (thinkingLevelMap) {
    model.thinkingLevelMap = thinkingLevelMap;
  }
  if (isPlainObject(rawModel.promptCache)) {
    model.promptCache = { ...rawModel.promptCache };
  }
  if (isPlainObject(rawModel.inputLimits)) {
    model.inputLimits = { ...rawModel.inputLimits };
  }
  if (headers) {
    model.headers = headers;
  }

  return model;
}

function buildProviderApiMap(models, fallbackApi) {
  const usedApis = Array.from(new Set(models.map((m) => m.api)));
  if (usedApis.length <= 1) {
    const onlyApi = usedApis[0] ?? fallbackApi;
    return API_FACTORIES[onlyApi]();
  }
  const map = {};
  for (const apiName of usedApis) {
    map[apiName] = API_FACTORIES[apiName]();
  }
  return map;
}

function buildProvider(rawProvider, index, agentSessionId) {
  if (!isPlainObject(rawProvider)) {
    throw new Error(`Invalid NexusMind catalog: provider at index ${index} must be an object`);
  }
  if (!isNonEmptyString(rawProvider.id)) {
    throw new Error(`Invalid NexusMind catalog: provider at index ${index} is missing required field "id"`);
  }
  const providerId = rawProvider.id.trim();

  if (!isNonEmptyString(rawProvider.name)) {
    throw new Error(`Invalid NexusMind catalog provider "${providerId}": missing required field "name"`);
  }
  if (!isNonEmptyString(rawProvider.api)) {
    throw new Error(`Invalid NexusMind catalog provider "${providerId}": missing required field "api"`);
  }
  const api = rawProvider.api.trim();
  if (!API_FACTORIES[api]) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}": unsupported api "${api}" (expected one of ${Object.keys(API_FACTORIES).join(", ")})`
    );
  }
  if (!isNonEmptyString(rawProvider.baseUrl)) {
    throw new Error(`Invalid NexusMind catalog provider "${providerId}": missing required field "baseUrl"`);
  }
  const baseUrl = rawProvider.baseUrl.trim();
  const envVars = parseAuthEnvVars(rawProvider.authEnvVars, providerId);
  const parsedHeaders = parseHeaders(rawProvider.headers, `provider "${providerId}"`);
  const headers = mergeAttributionHeaders(parsedHeaders, agentSessionId);

  if (!Array.isArray(rawProvider.models) || rawProvider.models.length === 0) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}": "models" must be a non-empty array`
    );
  }

  const models = rawProvider.models
    .map((rawModel, mIdx) => buildModel(rawModel, providerId, api, baseUrl, mIdx, agentSessionId))
    .filter((m) => m !== null);

  if (models.length === 0) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}": "models" has no chat models after filtering`
    );
  }

  const providerConfig = {
    id: providerId,
    name: rawProvider.name.trim(),
    baseUrl,
    auth: {
      apiKey: envApiKeyAuth(buildAuthLabel(rawProvider.name), envVars),
    },
    api: buildProviderApiMap(models, api),
    models,
  };

  if (headers) {
    providerConfig.headers = headers;
  }

  return createProvider(providerConfig);
}

export default async function setup() {
  const catalogPath = join(PACKAGE_DIR, CATALOG_FILENAME);
  let rawText;
  try {
    rawText = await readFile(catalogPath, "utf8");
  } catch (err) {
    if (err && err.code === "ENOENT") {
      console.warn(
        `[@nexusmind/pi-provider] catalog.json not found at ${catalogPath}; returning 0 providers so Buzz keeps other agents running.`
      );
      return { providers: [] };
    }
    throw err;
  }

  const catalog = JSON.parse(rawText);
  if (!isPlainObject(catalog)) {
    throw new Error("Invalid NexusMind catalog: root must be a JSON object");
  }
  if (!SUPPORTED_VERSIONS.has(catalog.version)) {
    throw new Error(
      `Invalid NexusMind catalog: unsupported version ${JSON.stringify(catalog.version)} (expected 1 or "1.1")`
    );
  }
  if (!Array.isArray(catalog.providers)) {
    throw new Error('Invalid NexusMind catalog: missing required array "providers"');
  }

  const agentSessionId = buildAgentSessionId(resolveAgentSlugFromEnv(process.env));
  const providers = catalog.providers.map((rawProvider, index) =>
    buildProvider(rawProvider, index, agentSessionId)
  );
  return { providers };
}
